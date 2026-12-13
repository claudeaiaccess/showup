// Deletes the signed-in person's account and everything that belongs to it.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data } = await db.auth.getUser(token);
  if (!data?.user) return Response.json({ error: "not signed in" }, { status: 401, headers: cors });
  const { error } = await db.auth.admin.deleteUser(data.user.id); // profile, habits etc. cascade
  if (error) return Response.json({ error: error.message }, { status: 500, headers: cors });
  return Response.json({ deleted: true }, { headers: cors });
});
