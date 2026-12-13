// Deletes the signed-in person's Showup data (profile, habits, history, partners).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const url = Deno.env.get("SUPABASE_URL")!;
const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const auth = req.headers.get("Authorization");
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth ?? "" } }, auth: { persistSession: false } });
  const { data: uid } = auth ? await asUser.rpc("whoami") : { data: null };
  if (!uid) return Response.json({ error: "not signed in" }, { status: 401, headers: cors });
  const { error } = await db.from("profiles").delete().eq("id", uid); // habits, check-ins, partners cascade
  if (error) return Response.json({ error: error.message }, { status: 500, headers: cors });
  if (/^[0-9a-f-]{36}$/.test(uid)) await db.auth.admin.deleteUser(uid).catch(() => {}); // pre-Clerk account
  return Response.json({ deleted: true }, { headers: cors });
});
