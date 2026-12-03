/** Default, editable content created for every new workspace. */

export const TEMPLATE_VARIABLES = ["first_name", "company_name", "service_name", "review_link", "account_manager", "brand_name"] as const;

export const DEFAULT_TEMPLATES = [
  {
    name: "Review request (WhatsApp)",
    channel: "whatsapp",
    purpose: "request",
    body:
      "Assalamualaikum {{first_name}},\n\nThank you for trusting {{brand_name}} with your business growth.\n\nWe would really appreciate it if you could share your honest experience of working with our team.\n\nIt only takes a few minutes:\n{{review_link}}\n\nThank you for your continued trust and support.\n{{account_manager}}",
  },
  {
    name: "Polite reminder (WhatsApp)",
    channel: "whatsapp",
    purpose: "reminder",
    body: "Hi {{first_name}}, a gentle reminder in case our earlier message got buried. If you have two minutes, your honest feedback would help us a lot:\n{{review_link}}\n\nNo pressure at all. Thank you!",
  },
  {
    name: "Thank you (WhatsApp)",
    channel: "whatsapp",
    purpose: "thank_you",
    body: "Thank you so much, {{first_name}}. We really appreciate you taking the time to share your experience with {{brand_name}}.",
  },
  {
    name: "Review request (Email)",
    channel: "email",
    purpose: "request",
    subject: "{{first_name}}, would you share your experience with {{brand_name}}?",
    body:
      "Hi {{first_name}},\n\nThank you for working with {{brand_name}}{{service_name}}. Your honest feedback helps us improve and helps other businesses make informed decisions.\n\nIt takes about two minutes:\n{{review_link}}\n\nWhatever your experience was, we would like to hear it.\n\nBest regards,\n{{account_manager}}\n{{brand_name}}",
  },
  {
    name: "Reminder (Email)",
    channel: "email",
    purpose: "reminder",
    subject: "A quick reminder from {{brand_name}}",
    body: "Hi {{first_name}},\n\nJust a gentle reminder about sharing your feedback. Here is your personal link again:\n{{review_link}}\n\nThank you,\n{{account_manager}}",
  },
  {
    name: "Review request (SMS)",
    channel: "sms",
    purpose: "request",
    body: "Hi {{first_name}}, thank you for choosing {{brand_name}}. Would you share your honest feedback? {{review_link}} Reply STOP to opt out.",
  },
];

export const DEFAULT_AUTOMATION = {
  name: "Review request with polite follow-ups",
  trigger: "project_completed",
  steps: [
    { type: "condition", config: { check: "consent", stopIfFalse: true } },
    { type: "send_whatsapp", config: { template: "Review request (WhatsApp)" } },
    { type: "wait", config: { days: 3 } },
    { type: "condition", config: { check: "not_completed", stopIfFalse: true } },
    { type: "send_whatsapp", config: { template: "Polite reminder (WhatsApp)" } },
    { type: "wait", config: { days: 4 } },
    { type: "condition", config: { check: "not_completed", stopIfFalse: true } },
    { type: "send_email", config: { template: "Reminder (Email)" } },
    { type: "stop", config: {} },
  ],
};

export const PIPELINE_STAGES = [
  { key: "eligible", label: "Eligible for Review Request" },
  { key: "scheduled", label: "Review Request Scheduled" },
  { key: "sent", label: "Review Request Sent" },
  { key: "opened", label: "Link Opened" },
  { key: "visited", label: "Review Portal Visited" },
  { key: "feedback", label: "Feedback Received" },
  { key: "platform_opened", label: "External Platform Opened" },
  { key: "awaiting_verification", label: "Review Awaiting Verification" },
  { key: "verified", label: "Review Verified" },
  { key: "testimonial", label: "Testimonial Received" },
  { key: "follow_up", label: "Follow-Up Required" },
  { key: "completed", label: "Campaign Completed" },
  { key: "opted_out", label: "Opted Out" },
] as const;
export type StageKey = (typeof PIPELINE_STAGES)[number]["key"];
export const stageLabel = (k: string) => PIPELINE_STAGES.find((s) => s.key === k)?.label ?? k;
/** Stages after which no more requests or reminders are sent. */
export const FINAL_STAGES = ["verified", "completed", "opted_out"];

export const TESTIMONIAL_PROMPTS = [
  "What challenges were you facing before working with us?",
  "How was your experience with our team?",
  "What improvements have you noticed?",
  "What would you tell another business considering our services?",
];

export const CONSENT_SCOPES = [
  { key: "website", label: "Publish on our website" },
  { key: "social", label: "Share on social media" },
  { key: "advertising", label: "Use in advertising" },
  { key: "case_study", label: "Use in a case study" },
  { key: "internal_only", label: "Internal use only" },
] as const;

export const REVIEW_PLATFORMS = [
  "google_business", "facebook", "clutch", "goodfirms", "the_manifest", "designrush", "sortlist", "techbehemoths", "trustpilot", "agency_spotter", "selectedfirms", "other",
];

export const AI_PLATFORMS = [
  { key: "chatgpt", label: "ChatGPT" },
  { key: "google_ai_overviews", label: "Google AI Overviews" },
  { key: "google_ai_mode", label: "Google AI Mode" },
  { key: "gemini", label: "Gemini" },
  { key: "perplexity", label: "Perplexity" },
  { key: "copilot", label: "Microsoft Copilot" },
  { key: "other", label: "Other" },
];

export const INTEGRATIONS = [
  { key: "google_business", name: "Google Business Profile", group: "Reviews", desc: "Sync reviews and reply from the inbox.", fields: ["account_id", "location_id"], secrets: ["oauth_refresh_token"], doc: "Requires Google Business Profile API access approved by Google and an OAuth client." },
  { key: "search_console", name: "Google Search Console", group: "SEO", desc: "Queries, pages and impressions for SEO and AEO reports.", fields: ["site_url"], secrets: ["oauth_refresh_token"], doc: "Create an OAuth client in Google Cloud and grant the site to the account." },
  { key: "ga4", name: "Google Analytics 4", group: "SEO", desc: "Traffic from review pages and AI referrals.", fields: ["property_id"], secrets: ["service_account_json"], doc: "Add the service account email as a Viewer on the GA4 property." },
  { key: "whatsapp_cloud", name: "WhatsApp Business Cloud API", group: "Messaging", desc: "Send approved templates automatically.", fields: ["phone_number_id", "business_account_id"], secrets: ["access_token"], doc: "Meta Business verification, a WhatsApp Business Account and approved message templates are required." },
  { key: "gohighlevel", name: "GoHighLevel", group: "Messaging", desc: "Sync contacts and send through your GHL sub-account.", fields: ["location_id"], secrets: ["api_key"], doc: "Use a Private Integration token from the sub-account settings." },
  { key: "resend", name: "Resend", group: "Messaging", desc: "Transactional and campaign email.", fields: ["from_email"], secrets: ["api_key"], doc: "Verify your sending domain in Resend, then paste an API key." },
  { key: "smtp", name: "SMTP", group: "Messaging", desc: "Any SMTP mailbox.", fields: ["host", "port", "user", "from_email"], secrets: ["password"], doc: "Use an app password where your provider requires it." },
  { key: "twilio", name: "Twilio SMS", group: "Messaging", desc: "SMS review requests and reminders.", fields: ["account_sid", "from_number"], secrets: ["auth_token"], doc: "Buy or verify a sender number; check local SMS rules for Pakistan." },
  { key: "openai", name: "OpenAI", group: "AI", desc: "Authority Intelligence assistant and API visibility checks.", fields: ["model"], secrets: ["api_key"], doc: "API responses are not the same as consumer ChatGPT answers; they are labelled as API measurements." },
  { key: "gemini", name: "Google Gemini", group: "AI", desc: "Alternative model for the assistant and API checks.", fields: ["model"], secrets: ["api_key"], doc: "Create a key in Google AI Studio." },
  { key: "perplexity", name: "Perplexity", group: "AI", desc: "API visibility checks with citations.", fields: ["model"], secrets: ["api_key"], doc: "Sonar API key from Perplexity settings." },
  { key: "ahrefs", name: "Ahrefs", group: "SEO", desc: "Backlinks and referring domains.", fields: ["target"], secrets: ["api_key"], doc: "Requires an Ahrefs plan with API access." },
  { key: "semrush", name: "Semrush", group: "SEO", desc: "Backlinks, keywords and competitor data.", fields: ["database"], secrets: ["api_key"], doc: "Requires Semrush API units." },
  { key: "supabase", name: "Supabase Storage", group: "Platform", desc: "Stores testimonial videos, audio and uploads.", fields: ["url", "bucket"], secrets: ["service_role_key"], doc: "Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_BUCKET as server environment variables." },
  { key: "slack", name: "Slack", group: "Notifications", desc: "Post new reviews and alerts to a channel.", fields: ["channel"], secrets: ["webhook_url"], doc: "Create an Incoming Webhook in your Slack workspace." },
  { key: "make", name: "Make", group: "Automation", desc: "Send events to Make scenarios.", fields: [], secrets: ["webhook_url"], doc: "Use a Custom Webhook module URL." },
  { key: "zapier", name: "Zapier", group: "Automation", desc: "Send events to Zaps.", fields: [], secrets: ["webhook_url"], doc: "Use a Catch Hook URL." },
  { key: "n8n", name: "n8n", group: "Automation", desc: "Send events to n8n workflows.", fields: [], secrets: ["webhook_url"], doc: "Use a Webhook node production URL." },
] as const;

export const PAGE_TEMPLATES = ["premium_gradient", "minimal_corporate", "modern_dark", "elegant_light", "customer_testimonial", "multi_platform"] as const;
export const TEMPLATE_INFO: Record<(typeof PAGE_TEMPLATES)[number], { name: string; desc: string }> = {
  premium_gradient: { name: "Premium Gradient", desc: "Light, animated brand glow" },
  minimal_corporate: { name: "Minimal Corporate", desc: "Clean white, business-first" },
  modern_dark: { name: "Modern Glass", desc: "Frosted light glass" },
  elegant_light: { name: "Elegant Light", desc: "Warm, soft and rounded" },
  customer_testimonial: { name: "Customer Testimonial", desc: "Testimonial collection first" },
  multi_platform: { name: "Multi-Platform Review", desc: "Review destinations first" },
};
