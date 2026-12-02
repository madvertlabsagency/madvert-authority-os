# Supabase

## Database

1. Create a project (region close to Pakistan, for example Mumbai `ap-south-1`).
2. Project Settings, Database: copy the **Transaction pooler** URI (port 6543) into `DATABASE_URL` and append `?pgbouncer=true`; copy the **Session pooler / direct** URI (port 5432) into `DATABASE_URL_UNPOOLED`.
3. Migrations enable row level security on every table and revoke access from the `anon` and `authenticated` roles. The app connects as the database owner from the server only; the Supabase anon key is not used, so the data API exposes nothing.

## Storage (testimonial uploads)

1. Storage: create a **private** bucket, for example `authority-uploads`.
2. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_BUCKET` in Vercel (server-only variables).
3. Files are served through `/api/files/...` to signed-in users only, and public testimonial media only after approval with consent.

The service role key bypasses RLS: never expose it to the browser or commit it.
