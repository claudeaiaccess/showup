# Database

The schema was applied directly to the Supabase project as these migrations
(see Supabase → Database → Migrations for the full SQL):

1. `showup_schema` – tables, triggers that create a profile on sign-up and link
   invites by email, and row-level security policies.
2. `lock_partner_fields` – stops users rewriting who a partnership points at.
3. `app_secret_rpc` – lets the edge function read Vault secrets (service role only).
4. `table_grants` – table privileges for the `authenticated` and `service_role` roles.

Scheduled job: `showup-daily-check` (pg_cron, minute 5 of every hour) calls the
`daily-check` edge function with the `cron_secret` from Vault.
