# Integrations

Configure in **Integrations** (workspace owners). Secrets are encrypted with `ENCRYPTION_KEY` and never sent back to the browser. Saving sets the status to *Configuration required*; only a successful **Test connection** sets *Connected*.

| Integration | Test performed | Used for |
| --- | --- | --- |
| Resend | `GET /domains` | Email requests, reminders, password reset |
| Twilio | Fetch account | SMS requests |
| WhatsApp Cloud API | Fetch phone number | Reserved for approved templates; sending today is manual click-to-chat |
| GoHighLevel | Fetch location | Contact sync (planned) |
| OpenAI / Gemini | List models | Assistant answers, API visibility checks |
| Perplexity | 1-token request | API visibility checks with citations |
| Ahrefs / Semrush | Usage endpoint | Backlink and keyword data (import planned) |
| Supabase Storage | Fetch bucket | Uploads |
| Slack / Make / Zapier / n8n | Posts a test event | Notifications and automation |
| Google Business Profile, Search Console, GA4, SMTP | None | Need OAuth or extra work; shown as *Not yet supported* after a test |

## WhatsApp policy

Authority OS never automates a personal WhatsApp account. Review requests open a prefilled `wa.me` chat that a team member sends. Automated sending will use only the official WhatsApp Business Cloud API with Meta-approved templates and recorded opt-in.

## Outgoing webhooks

Events: `review.created`, `review.verified`, `feedback.submitted`, `testimonial.submitted`, `request.stage_changed`, `contact.created`, `campaign.launched`.
Each POST carries `x-madvert-event` and `x-madvert-signature: sha256=<hex HMAC of the raw body with your signing secret>`.

## API visibility checks

API answers come from the model API, not the consumer ChatGPT, Gemini or Perplexity apps, and are labelled "API model" everywhere. They are not rankings.
