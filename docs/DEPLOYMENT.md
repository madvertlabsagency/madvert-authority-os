# Deployment (Vercel) and DNS

## 1. Repository

Push this project to its own GitHub repository (for example `madvert-authority-os`). It is independent of the MADVERT LABS website repository.

## 2. Database and file storage

Easiest (no Supabase): in the Vercel project open **Storage**.
- **Create Database, Neon (Postgres)**, connect it to the project. Vercel adds `DATABASE_URL` and `DATABASE_URL_UNPOOLED` automatically.
- **Create Blob store**, connect it. Vercel adds `BLOB_READ_WRITE_TOKEN` automatically; testimonial uploads use it.

Alternative: a Supabase project (see [SUPABASE.md](SUPABASE.md)).

## 3. Vercel project

1. Import the repository in Vercel. Framework: Next.js. Build command: `npm run vercel-build` (runs migrations, the idempotent seed, then `next build`).
2. Add environment variables from `.env.example` for Production (and Preview if used). Required: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `SESSION_SECRET`, `ENCRYPTION_KEY`, `APP_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CRON_SECRET`.
3. Deploy. `vercel.json` registers the cron `/api/cron/run` once a day at 04:00 UTC (follow-ups, scheduled campaigns, waiting automations, retention), which works on every Vercel plan. On Vercel Pro you can change it to every 15 minutes (`*/15 * * * *`).

## 4. Domain `reputation.madvertlabs.com`

Do this only with approval from whoever manages the madvertlabs.com DNS. Do not change existing records.

Note: on Vercel, one request body is limited to about 4.5 MB, so large video testimonials need direct-to-storage upload (planned). Written and short audio testimonials work.

1. Vercel: Project, Settings, Domains, add `reputation.madvertlabs.com`.
2. DNS provider: add **one new record**

   | Type | Name | Value |
   | --- | --- | --- |
   | CNAME | `reputation` | `cname.vercel-dns.com` (use the exact value Vercel shows) |

3. Wait for Vercel to verify and issue the certificate, then set `APP_URL=https://reputation.madvertlabs.com` and redeploy.

No MX, SPF, DKIM or root records change. For sending email from `team@madvertlabs.com` via Resend, Resend will ask for its own DKIM/SPF records; add those only after review, since they touch email delivery.

## 5. After deploy

Sign in, change the admin password, follow the first-day checklist in [SETUP.md](SETUP.md).
