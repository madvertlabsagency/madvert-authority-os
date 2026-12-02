# Security

- **Authentication**: email and password (bcrypt), signed HTTP-only `SameSite=Lax` session cookie (JWT, `SESSION_SECRET`), rate-limited login and password reset, one-time reset tokens.
- **Authorization**: six roles with ranked permissions checked in every server action and route; all queries are scoped to the active workspace; workspace switching checks membership.
- **Database**: RLS enabled on all tables, `anon`/`authenticated` revoked; no client-side database access.
- **Secrets**: integration credentials and review-link tokens are sealed with AES-256-GCM (`ENCRYPTION_KEY`); tokens are looked up by SHA-256 hash.
- **Public endpoints** (`/api/public/*`): zod validation, rate limits, honeypot fields, file type and size limits, consent recorded with every testimonial.
- **SSRF**: the page audit only fetches public http(s) addresses and refuses private ranges.
- **Headers**: `X-Frame-Options SAMEORIGIN` (widgets under `/w/*` are embeddable), `Referrer-Policy`, `Permissions-Policy`, `nosniff`.
- **Cron**: `/api/cron/run` requires `Authorization: Bearer $CRON_SECRET`.
- **Audit log** for sign-ins, role changes, integrations, Demo and Test Mode changes.
- **Live sending** requires Test Mode off (owner only) and campaign approval (manager or above).

Report issues to team@madvertlabs.com.
