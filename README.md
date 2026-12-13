# Showup

A habit tracker you share with a friend. Check in each day; your accountability
partner sees your streaks and gets an email the morning after you miss.

- **Front end:** static `index.html` + `app.js` + `styles.css`, hosted on Netlify.
- **Data and sign-in:** Supabase (tables `profiles`, `habits`, `checkins`,
  `partnerships`, `nudges`, `alerts_sent`, all with row-level security).
- **Missed-day emails:** the `daily-check` Supabase Edge Function
  (`supabase/functions/daily-check`) runs hourly via `pg_cron` and sends through
  Resend. Secrets (`resend_api_key`, `cron_secret`, optional `app_url`) live in
  Supabase Vault.

The Supabase key in `app.js` is the publishable key; it is meant to be public.

## Sending to friends

Until a domain is verified in Resend, alerts can only be delivered to the Resend
account owner's address, so the function sends them there with the intended
recipient in the subject. After verifying a domain, change `FROM` in the
function to an address on that domain.
