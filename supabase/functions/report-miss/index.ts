// Called by the app when someone marks a habit as missed for today.
// Emails their partners right away (instead of waiting for the next-morning check).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const FROM = "Showup <onboarding@resend.dev>";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

// Who is calling? Asks Postgres with the caller's own token, so Clerk and Supabase tokens both work.
async function whoami(req: Request): Promise<string | null> {
  const auth = req.headers.get("Authorization");
  if (!auth) return null;
  const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } }, auth: { persistSession: false },
  });
  const { data, error } = await asUser.rpc("whoami");
  return error ? null : (data as string | null);
}

async function secret(name: string): Promise<string> {
  const { data, error } = await db.rpc("app_secret", { secret_name: name });
  if (error || !data) throw new Error(`missing secret ${name}`);
  return data as string;
}
function safeTz(tz: string): string {
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return tz; } catch { return "UTC"; }
}
const localDate = (tz: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const addDays = (day: string, n: number) => { const t = new Date(day + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function emailHtml(name: string, habit: string, streak: number, appUrl: string): string {
  const btn = appUrl
    ? `<p style="margin:24px 0 0"><a href="${appUrl}" style="display:inline-block;background:#16181D;color:#fff;text-decoration:none;font-weight:600;padding:14px 22px;border-radius:12px">Send ${esc(name)} a nudge</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#ECEAE3;font-family:Inter,Arial,sans-serif;color:#16181D">
<div style="max-width:560px;margin:0 auto;padding:24px"><div style="background:#fff;border-radius:16px;padding:32px">
<div style="font-weight:700;font-size:18px;margin-bottom:20px">Showup</div>
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">${esc(name)} missed ${esc(habit)} today</h1>
<p style="margin:0;font-size:16px;line-height:1.5;color:#3E4248">${esc(name)} marked <strong style="color:#16181D">${esc(habit)}</strong> as missed for today.${streak > 0 ? ` Their ${streak}-day streak has reset.` : ""}</p>
${btn}</div>
<p style="font-size:12px;line-height:1.5;color:#4A4E55;text-align:center;margin:16px 0 0">You're getting this because ${esc(name)} added you as their accountability partner.</p>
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
  const owner = body.match(/own email address \(([^)\s]+@[^)\s]+)\)/i)?.[1];
  if (res.status === 403 && owner && owner.toLowerCase() !== to.toLowerCase()) {
    res = await send(owner, `[For ${to}] ${subject}`);
    return { ok: res.ok, to: owner };
  }
  return { ok: false, to, detail: body };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const uid = await whoami(req);
    if (!uid) return json({ error: "not signed in" }, 401);
    const user = { id: uid };
    const { habit_id } = await req.json().catch(() => ({}));
    if (!habit_id) return json({ error: "habit_id required" }, 400);

    const { data: me } = await db.from("profiles").select("display_name, timezone").eq("id", user.id).single();
    const tz = safeTz(me?.timezone ?? "UTC");
    const today = localDate(tz);

    const { data: habit } = await db.from("habits").select("id, name, shared, archived")
      .eq("id", habit_id).eq("user_id", user.id).single();
    if (!habit || habit.archived) return json({ error: "habit not found" }, 404);
    if (!habit.shared) return json({ sent: [] }); // private habit: nobody to tell

    const { data: mark } = await db.from("checkins").select("status")
      .eq("habit_id", habit_id).eq("day", today).maybeSingle();
    if (mark?.status !== "missed") return json({ error: "not marked missed today" }, 409);

    const { data: checks } = await db.from("checkins").select("day")
      .eq("habit_id", habit_id).eq("status", "done").gte("day", addDays(today, -90));
    const done = new Set((checks ?? []).map((c) => c.day));
    let streak = 0;
    for (let d = addDays(today, -1); done.has(d); d = addDays(d, -1)) streak++;

    const { data: links } = await db.from("partnerships")
      .select("id, partner_email, partner:profiles!partnerships_partner_id_fkey(display_name)")
      .eq("owner_id", user.id).eq("alerts_enabled", true);
    const key = await secret("resend_api_key");
    const appUrl = await secret("app_url").catch(() => "");
    const name = me?.display_name || "Your friend";
    const sent: string[] = [];
    for (const link of links ?? []) {
      const { data: already } = await db.from("alerts_sent").select("habit_id")
        .eq("partnership_id", link.id).eq("habit_id", habit_id).eq("day", today).maybeSingle();
      if (already) continue;
      const r = await sendEmail(key, link.partner_email, `${name} missed ${habit.name} today`, emailHtml(name, habit.name, streak, appUrl));
      if (r.ok) {
        await db.from("alerts_sent").insert({ partnership_id: link.id, habit_id, day: today });
        // deno-lint-ignore no-explicit-any
        sent.push((link as any).partner?.display_name || link.partner_email);
      }
    }
    return json({ sent });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
