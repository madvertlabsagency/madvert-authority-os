# MADVERT Authority OS

Reputation management and AI brand intelligence platform for MADVERT LABS.
Planned address: `https://reputation.madvertlabs.com`. Public review page: `/review/madvert-labs`; personal links: `/r/[token]`.

## What it does

| Area | Highlights |
| --- | --- |
| Command Center | Live KPIs from the database, trends, funnel, AI mention rate, weekly plan |
| Reputation | Review inbox with reply drafts, verification, public review pages (6 templates, QR, UTM), testimonials (written, video, audio with consent), private feedback, embeddable widgets |
| Review requests | Personal tokens, 13-stage pipeline (drag and drop), campaigns with approval, follow-ups, opt-out, frequency limits |
| Messaging | WhatsApp click-to-chat (no unofficial automation), email via Resend, SMS via Twilio, templates, conversation log, Test Mode |
| Automations | Trigger, condition, wait and send steps, consent check required, cron runner |
| CRM | Contacts, companies, segments, timeline, consent records, duplicate detection, CSV import and export |
| Brand Authority | 53 platform directory, listings with manual verification, NAP citations, brand profile with Organization schema, mentions, backlinks, PR |
| AI SEO Intelligence | 100 tracked prompts, manual and API measurements (labelled separately), citations, competitor comparison (sourced values only), keyword gaps, SEO and AEO page audit, content plan |
| Reports | 9 report types, print view, PDF and CSV, each listing period, sources and limitations |
| Authority Intelligence | Rule-based weekly plan and Q&A from workspace data; uses OpenAI or Gemini when connected |
| Platform | Multi-workspace, 6 roles, audit log, Demo Mode, Test Mode, outgoing signed webhooks, 18 integration cards with real connection tests |

## Ground rules built into the product

- No fake reviews, no review gating: every visitor sees every enabled review destination regardless of rating.
- Opening a review link is never counted as a published review. Only reviews marked verified count.
- Integrations show **Connected** only after a real API call succeeds.
- Sample data is flagged `isDemo`, labelled in the UI, hidden when Demo Mode is off, and deletable in Settings.
- Test Mode (on by default) logs email and SMS without sending them.
- Only verified MADVERT LABS profile URLs are stored. Everything else is marked Verification Required.
- Credentials are encrypted server-side (AES-256-GCM) and never returned to the browser.

## Stack

Next.js 16 (App Router, server actions), React 19, TypeScript, Tailwind CSS v4, Prisma 7 on Supabase Postgres, Recharts, @react-pdf/renderer.

## Quick start (local)

```bash
cp .env.example .env        # fill DATABASE_URL, SESSION_SECRET, ENCRYPTION_KEY, ADMIN_*
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev                 # http://localhost:3400
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server on port 3400 |
| `npm run build` | Production build |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm test` | Unit tests (`tests/`) |
| `npm run db:migrate` / `npm run db:seed` | Apply migrations / seed (idempotent) |

## Documentation

- [Setup](docs/SETUP.md)
- [Deployment and DNS](docs/DEPLOYMENT.md)
- [Supabase](docs/SUPABASE.md)
- [Integrations](docs/INTEGRATIONS.md)
- [Security](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Backup and recovery](docs/BACKUP.md)
