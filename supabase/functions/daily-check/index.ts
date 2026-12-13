// Runs every hour (pg_cron). Three jobs, each in the person's own time zone:
//  1. At a partner's alert hour: email them about daily habits their friend missed yesterday.
//  2. Mondays at the alert hour: email them about weekly habits that fell short last week.
//  3. At a habit's reminder hour: remind its owner if they haven't checked in yet today.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const FROM = "Showup <onboarding@resend.dev>";
let APP_URL = "";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

async function secret(name: string): Promise<string> {
  const { data, error } = await db.rpc("app_secret", { secret_name: name });
  if (error || !data) throw new Error(`missing secret ${name}`);
  return data as string;
}
const localDate = (tz: string, d = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const localHour = (tz: string, d = new Date()) =>
  Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(d));
const addDays = (day: string, n: number) => { const t = new Date(day + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dow = (day: string) => (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7; // Monday = 0
const prettyDay = (day: string) => new Date(day + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
const safeTz = (tz: string) => { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return tz; } catch { return "UTC"; } };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function shell(title: string, body: string, button: string, footer: string): string {
  const btn = APP_URL && button
    ? `<p style="margin:24px 0 0"><a href="${APP_URL}" style="display:inline-block;background:#16181D;color:#fff;text-decoration:none;font-weight:600;padding:14px 22px;border-radius:12px">${esc(button)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#ECEAE3;font-family:Inter,Arial,sans-serif;color:#16181D">
<div style="max-width:560px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:16px;padding:32px">
<div style="font-weight:700;font-size:18px;margin-bottom:20px">Showup</div>
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">${esc(title)}</h1>
<div style="font-size:16px;line-height:1.5;color:#3E4248">${body}</div>${btn}</div>
<p style="font-size:12px;line-height:1.5;color:#4A4E55;text-align:center;margin:16px 0 0">${esc(footer)}</p>
</div></body></html>`;
}

async function sendEmail(key: string, to: string, subject: string, html: string) {
  const send = (addr: string, subj: string) => fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [addr], subject: subj, html }),
  });
  let res = await send(to, subject);
  if (res.ok) return { ok: true, to };
  const body = await res.text();
  // Without a verified domain Resend only delivers to the account owner's address.
  const owner = body.match(/own email address \(([^)\s]+@[^)\s]+)\)/i)?.[1];
  if (res.status === 403 && owner && owner.toLowerCase() !== to.toLowerCase()) {
    res = await send(owner, `[For ${to}] ${subject}`);
    return { ok: res.ok, to: owner };
  }
  return { ok: false, to, detail: body };
}

type Habit = { id: string; name: string; created_at: string; per_week: number | null };

Deno.serve(async (req) => {
  try {
    if (req.headers.get("x-cron-secret") !== await secret("cron_secret")) return new Response("forbidden", { status: 403 });
    const url = new URL(req.url);
    const force = url.searchParams.get("force") === "1";
    const dry = url.searchParams.get("dry") === "1";
    const key = await secret("resend_api_key");
    APP_URL = await secret("app_url").catch(() => "");
    const report: unknown[] = [];

    // ---------- partner alerts ----------
    const { data: links, error } = await db.from("partnerships")
      .select("id, owner_id, partner_email, alert_hour, owner:profiles!partnerships_owner_id_fkey(display_name, timezone)")
      .eq("alerts_enabled", true);
    if (error) throw error;
    for (const link of links ?? []) {
      // deno-lint-ignore no-explicit-any
      const owner = (link as any).owner as { display_name: string; timezone: string };
      const tz = safeTz(owner.timezone);
      if (!force && localHour(tz) !== link.alert_hour) continue;
      const today = localDate(tz);
      const yesterday = addDays(today, -1);
      const { data: habits } = await db.from("habits").select("id, name, created_at, per_week")
        .eq("user_id", link.owner_id).eq("shared", true).eq("archived", false);
      const all = (habits ?? []) as Habit[];
      if (!all.length) continue;
      const { data: checks } = await db.from("checkins").select("habit_id, day")
        .in("habit_id", all.map((h) => h.id)).eq("status", "done").gte("day", addDays(today, -90));
      const done = new Set((checks ?? []).map((c) => `${c.habit_id}|${c.day}`));
      const { data: already } = await db.from("alerts_sent").select("habit_id, day").eq("partnership_id", link.id).gte("day", addDays(today, -8));
      const sent = new Set((already ?? []).map((a) => `${a.habit_id}|${a.day}`));
      const lines: string[] = [];
      const record: { habit_id: string; day: string }[] = [];

      for (const h of all.filter((h) => h.per_week == null && localDate(tz, new Date(h.created_at)) <= yesterday)) {
        if (done.has(`${h.id}|${yesterday}`) || sent.has(`${h.id}|${yesterday}`)) continue;
        let streak = 0;
        for (let d = addDays(yesterday, -1); done.has(`${h.id}|${d}`); d = addDays(d, -1)) streak++;
        lines.push(`<li><strong style="color:#16181D">${esc(h.name)}</strong> on ${prettyDay(yesterday)}${streak ? ` <span style="color:#6E2C0E">· ${streak}-day streak reset</span>` : ""}</li>`);
        record.push({ habit_id: h.id, day: yesterday });
      }
      if (dow(today) === 0 || force) { // Monday: look back at last week
        const lastMon = addDays(today, -7 - dow(today)), lastSun = addDays(lastMon, 6);
        for (const h of all.filter((h) => h.per_week != null && localDate(tz, new Date(h.created_at)) <= lastMon)) {
          if (sent.has(`${h.id}|${lastSun}`)) continue;
          let n = 0; for (let d = lastMon; d <= lastSun; d = addDays(d, 1)) if (done.has(`${h.id}|${d}`)) n++;
          if (n >= h.per_week!) continue;
          lines.push(`<li><strong style="color:#16181D">${esc(h.name)}</strong> · ${n} of ${h.per_week} days last week</li>`);
          record.push({ habit_id: h.id, day: lastSun });
        }
      }
      if (!lines.length) continue;
      const name = owner.display_name || "Your friend";
      const subject = lines.length === 1 ? `${name} fell behind on a habit` : `${name} fell behind on ${lines.length} habits`;
      if (dry) { report.push({ kind: "partner", to: link.partner_email, subject }); continue; }
      const html = shell(`${name} didn't show up`, `<ul style="margin:0;padding-left:20px">${lines.join("")}</ul>`,
        `Send ${name} a nudge`, `You're getting this because ${name} added you as their accountability partner.`);
      const r = await sendEmail(key, link.partner_email, subject, html);
      if (r.ok) await db.from("alerts_sent").insert(record.map((x) => ({ partnership_id: link.id, ...x })));
      report.push({ kind: "partner", subject, ...r });
    }

    // ---------- reminders to yourself ----------
    const { data: people } = await db.from("profiles").select("id, email, display_name, timezone").eq("remind_enabled", true);
    for (const p of people ?? []) {
      const tz = safeTz(p.timezone);
      const hour = localHour(tz);
      const today = localDate(tz);
      const { data: habits } = await db.from("habits").select("id, name")
        .eq("user_id", p.id).eq("archived", false).eq("remind_hour", hour);
      if (!habits?.length) continue;
      const { data: already } = await db.from("reminders_sent").select("hour").eq("user_id", p.id).eq("day", today).eq("hour", hour);
      if (already?.length) continue;
      const { data: checks } = await db.from("checkins").select("habit_id").eq("user_id", p.id).eq("day", today);
      const marked = new Set((checks ?? []).map((c) => c.habit_id));
      const open = habits.filter((h) => !marked.has(h.id));
      if (!open.length) continue;
      const subject = open.length === 1 ? `Reminder: ${open[0].name}` : `${open.length} habits still to check in`;
      if (dry) { report.push({ kind: "reminder", to: p.email, subject }); continue; }
      const html = shell("Time to check in", `Still open today: <strong style="color:#16181D">${open.map((h) => esc(h.name)).join(", ")}</strong>.`,
        "Check in now", "You can turn reminders off in Showup's settings.");
      const r = await sendEmail(key, p.email, subject, html);
      if (r.ok) await db.from("reminders_sent").insert({ user_id: p.id, day: today, hour });
      report.push({ kind: "reminder", subject, ...r });
    }

    return Response.json({ ok: true, report });
  } catch (e) {
    return Response.json({ ok: false, error: String(e) }, { status: 500 });
  }
});
