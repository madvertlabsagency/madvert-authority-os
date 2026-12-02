# Setup

## Requirements

- Node.js 20.19+ (22 recommended)
- PostgreSQL 15+ (Supabase in production, any local Postgres for development)

## Steps

1. `cp .env.example .env` and fill in the required values.
   - `openssl rand -hex 32` for `SESSION_SECRET`, `ENCRYPTION_KEY` and `CRON_SECRET`.
2. `npm install` (runs `prisma generate`).
3. `npx prisma migrate deploy` creates all tables and enables row level security.
4. `npm run db:seed` creates roles, the platform directory, the MADVERT LABS workspace, the admin user, the brand profile, listings, review page, templates, 100 AI prompts and (unless `SEED_DEMO=false`) labelled sample data. Safe to run again.
5. `npm run dev`, open `http://localhost:3400`, sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## First-day checklist

1. Change the admin password (Forgot password flow) and add team members in **Team**.
2. Review **Brand Profile**; confirm the address, phone and services.
3. Work through **Listings**: open each Verification Required platform, confirm or create the profile, paste the real URL, record the check.
4. Add verified review links to the review page in **Review Collection Pages**.
5. Connect Resend (and Twilio if needed) in **Integrations**, run Test connection.
6. Turn off Demo Mode (or delete sample data) in **Settings** before real use.
7. Turn off Test Mode only after a test campaign to your own address and an administrator's approval.
