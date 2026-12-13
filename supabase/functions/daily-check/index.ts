// Runs every hour. For each partnership whose owner has just reached the
// alert hour in their own time zone, emails the partner about any shared
// habit the owner didn't check in for yesterday.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const FROM = "Showup <onboarding@resend.dev>";
let APP_URL = "";

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

async function secret(name: string): Promise<string> {
  const { data, error } = await db.rpc("app_secret", { secret_name: name });
  if (error || !data) throw new Error(`missing secret ${name}`);
  return data as string;
}

function localDate(tz: string, d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
function localHour(tz: string, d = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(d));
}
function addDays(day: string, n: number): string {
  const t = new Date(day + "T12:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
function prettyDay(day: string): string {
  return new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
}
function safeTz(tz: string): string {
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return tz; } catch { return "UTC"; }
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function emailHtml(name: string, missed: { name: string; streak: number }[], day: string): string {
  const rows = missed.map((m) =>
    `<li style="margin:0 0 6px"><strong style="color:#16181D">${esc(m.name)}</strong>${m.streak > 0 ? ` <span style="color:#6E2C0E">· ${m.streak}-day streak reset</span>` : ""}</li>`
  ).join("");
  const link = APP_URL
    ? `<p style="margin:24px 0 0"><a href="${APP_URL}" style="display:inline-block;background:#16181D;color:#fff;text-decoration:none;font-weight:600;padding:14px 22px;border-radius:12px">Send ${esc(name)} a nudge</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#ECEAE3;font-family:Inter,Arial,sans-serif;color:#16181D">
<div style="max-width:560px;margin:0 auto;padding:24px">
<div style="background:#fff;border-radius:16px;padding:32px">
<div style="font-weight:700;font-size:18px;margin-bottom:20px">Showup</div>
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">${esc(name)} didn't check in yesterday</h1>
<p style="margin:0 0 12px;font-size:16px;line-height:1.5;color:#3E4248">On ${prettyDay(day)}, ${esc(name)} missed:</p>
<ul style="margin:0;padding-left:20px;font-size:16px;line-height:1.5;color:#3E4248">${rows}</ul>
${link}
</div>
<p style="font-size:12px;line-height:1.5;color:#4A4E55;text-align:center;margin:16px 0 0">You're getting this because ${esc(name)} added you as their accountability partner.</p>
</div></body></html>`;
}

async function sendEmail(key: string, to: string, subject: string, html: string): Promise<{ ok: boolean; to: string; detail?: string }> {
  const send = (addr: string, subj: string) =>
    fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [addr], subject: subj, html }),
    });
  let res = await send(to, subject);
  if (res.ok) return { ok: true, to };
  const body = await res.text();
  // Without a verified domain Resend only delivers to the account owner's address.
  // Fall back to that address so the alert can still be seen while testing.
  const owner = body.match(/own email address \(([^)\s]+@[^)\s]+)\)/i)?.[1];
  if (res.status === 403 && owner && owner.toLowerCase() !== to.toLowerCase()) {
    res = await send(owner, `[For ${to}] ${subject}`);
    if (res.ok) return { ok: true, to: owner, detail: "sent to Resend account owner (no domain yet)" };
    return { ok: false, to: owner, detail: await res.text() };
  }
  return { ok: false, to, detail: body };
}

Deno.serve(async (req) => {
  try {
    const cronSecret = await secret("cron_secret");
    if (req.headers.get("x-cron-secret") !== cronSecret) {
      return new Response("forbidden", { status: 403 });
    }
    const url = new URL(req.url);
    const force = url.searchParams.get("force") === "1"; // ignore the alert hour
    const dry = url.searchParams.get("dry") === "1"; // don't send or record

    const resendKey = await secret("resend_api_key");
    APP_URL = await secret("app_url").catch(() => "");
    const { data: links, error } = await db
      .from("partnerships")
      .select("id, owner_id, partner_email, alert_hour, owner:profiles!partnerships_owner_id_fkey(display_name, timezone)")
      .eq("alerts_enabled", true);
    if (error) throw error;

    const report: unknown[] = [];
    for (const link of links ?? []) {
      // deno-lint-ignore no-explicit-any
      const owner = (link as any).owner as { display_name: string; timezone: string };
      const tz = safeTz(owner.timezone);
      if (!force && localHour(tz) !== link.alert_hour) continue;

      const today = localDate(tz);
      const yesterday = addDays(today, -1);

      const { data: habits } = await db
        .from("habits")
        .select("id, name, created_at")
        .eq("user_id", link.owner_id)
        .eq("shared", true)
        .eq("archived", false);
      const eligible = (habits ?? []).filter((h) => localDate(tz, new Date(h.created_at)) <= yesterday);
      if (!eligible.length) continue;
      const ids = eligible.map((h) => h.id);

      const since = addDays(yesterday, -90);
      const [{ data: checks }, { data: already }] = await Promise.all([
        db.from("checkins").select("habit_id, day").in("habit_id", ids).eq("status", "done").gte("day", since),
        db.from("alerts_sent").select("habit_id").eq("partnership_id", link.id).eq("day", yesterday),
      ]);
      const done = new Set((checks ?? []).map((c) => `${c.habit_id}|${c.day}`));
      const sentBefore = new Set((already ?? []).map((a) => a.habit_id));

      const missed = eligible
        .filter((h) => !done.has(`${h.id}|${yesterday}`) && !sentBefore.has(h.id))
        .map((h) => {
          let streak = 0;
          for (let d = addDays(yesterday, -1); done.has(`${h.id}|${d}`); d = addDays(d, -1)) streak++;
          return { id: h.id, name: h.name, streak };
        });
      if (!missed.length) continue;

      const name = owner.display_name || "Your friend";
      const subject = missed.length === 1
        ? `${name} missed ${missed[0].name} yesterday`
        : `${name} missed ${missed.length} habits yesterday`;

      if (dry) { report.push({ link: link.id, to: link.partner_email, subject }); continue; }

      const result = await sendEmail(resendKey, link.partner_email, subject, emailHtml(name, missed, yesterday));
      if (result.ok) {
        await db.from("alerts_sent").insert(missed.map((m) => ({ partnership_id: link.id, habit_id: m.id, day: yesterday })));
      }
      report.push({ link: link.id, subject, ...result });
    }
    return Response.json({ ok: true, report });
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
});
