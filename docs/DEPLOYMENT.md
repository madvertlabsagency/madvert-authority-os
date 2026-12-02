# Deployment (Vercel) and DNS

## 1. Repository

Push this project to its own GitHub repository (for example `madvert-authority-os`). It is independent of the MADVERT LABS website repository.

## 2. Database

Create a Supabase project (see [SUPABASE.md](SUPABASE.md)) and copy the pooled and direct connection strings.

## 3. Vercel project

1. Import the repository in Vercel. Framework: Next.js. Build command: `npm run vercel-build` (runs migrations, the idempotent seed, then `next build`).
2. Add environment variables from `.env.example` for Production (and Preview if used). Required: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `SESSION_SECRET`, `ENCRYPTION_KEY`, `APP_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CRON_SECRET`.
3. Deploy. `vercel.json` registers the cron `/api/cron/run` every 15 minutes (follow-ups, scheduled campaigns, waiting automations, retention). Cron frequency below daily requires a paid Vercel plan; on Hobby, change the schedule to daily.

## 4. Domain `authority.madvertlabs.com`

Do this only with approval from whoever manages the madvertlabs.com DNS. Do not change existing records.

1. Vercel: Project, Settings, Domains, add `authority.madvertlabs.com`.
2. DNS provider: add **one new record**

   | Type | Name | Value |
   | --- | --- | --- |
   | CNAME | `authority` | `cname.vercel-dns.com` (use the exact value Vercel shows) |

3. Wait for Vercel to verify and issue the certificate, then set `APP_URL=https://authority.madvertlabs.com` and redeploy.

No MX, SPF, DKIM or root records change. For sending email from `team@madvertlabs.com` via Resend, Resend will ask for its own DKIM/SPF records; add those only after review, since they touch email delivery.

## 5. After deploy

Sign in, change the admin password, follow the first-day checklist in [SETUP.md](SETUP.md).
