import { AI_PLATFORMS, PIPELINE_STAGES, REVIEW_PLATFORMS } from "./defaults";

/**
 * Declarative description of each record type. One generic engine (list, search, filter, sort,
 * paginate, create, edit, bulk delete, CSV import and export) works from these definitions.
 */
export type FieldType = "text" | "textarea" | "select" | "number" | "date" | "url" | "email" | "bool" | "tags" | "rating";
export type Opt = { value: string; label: string };
export type Field = {
  key: string;
  label: string;
  type: FieldType;
  options?: Opt[];
  required?: boolean;
  list?: boolean; // show as a column
  filter?: boolean; // offer as a filter (select/bool)
  hint?: string;
  readonly?: boolean;
  full?: boolean; // full width in the form
};
export type Resource = {
  key: string;
  model: string; // prisma delegate name
  title: string;
  singular: string;
  description: string;
  fields: Field[];
  search: string[];
  sort: { field: string; dir: "asc" | "desc" };
  demo: boolean;
  softDelete?: boolean;
  perm: "records.write" | "intel.write";
  detail?: string; // href prefix for a detail page
  baseWhere?: Record<string, unknown>;
};

const o = (...v: string[]): Opt[] => v.map((x) => ({ value: x, label: x.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) }));
const SENT = o("positive", "neutral", "negative");
const platformOpts: Opt[] = REVIEW_PLATFORMS.map((p) => ({ value: p, label: p.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace("Google Business", "Google") }));

export const RESOURCES: Record<string, Resource> = {
  contacts: {
    key: "contacts",
    model: "contact",
    title: "Contacts",
    singular: "contact",
    description: "Every customer, their consent, review status and history.",
    search: ["firstName", "lastName", "email", "phone", "projectName"],
    sort: { field: "createdAt", dir: "desc" },
    demo: true,
    softDelete: true,
    perm: "records.write",
    detail: "/contacts",
    fields: [
      { key: "firstName", label: "First name", type: "text", required: true, list: true },
      { key: "lastName", label: "Last name", type: "text", list: true },
      { key: "email", label: "Email", type: "email", list: true },
      { key: "phone", label: "Phone", type: "text" },
      { key: "whatsapp", label: "WhatsApp", type: "text", list: true },
      { key: "website", label: "Website", type: "url" },
      { key: "country", label: "Country", type: "text" },
      { key: "timezone", label: "Time zone", type: "text" },
      { key: "preferredChannel", label: "Preferred channel", type: "select", options: o("whatsapp", "email", "sms"), filter: true },
      { key: "services", label: "Services purchased", type: "tags" },
      { key: "projectName", label: "Project", type: "text", list: true },
      { key: "projectCompletedAt", label: "Project completed", type: "date" },
      { key: "accountManager", label: "Account manager", type: "text" },
      { key: "status", label: "Customer status", type: "select", options: o("lead", "active", "completed", "churned"), filter: true, list: true },
      { key: "reviewStatus", label: "Review status", type: "select", options: PIPELINE_STAGES.map((s) => ({ value: s.key, label: s.label })), filter: true, list: true },
      { key: "nextFollowUpAt", label: "Next follow-up", type: "date", list: true },
      { key: "tags", label: "Tags", type: "tags", list: true },
      { key: "optedOut", label: "Opted out", type: "bool", filter: true },
    ],
  },
  companies: {
    key: "companies",
    model: "company",
    title: "Companies",
    singular: "company",
    description: "Organisations your contacts belong to.",
    search: ["name", "website", "industry"],
    sort: { field: "name", dir: "asc" },
    demo: true,
    softDelete: true,
    perm: "records.write",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "website", label: "Website", type: "url", list: true },
      { key: "industry", label: "Industry", type: "text", list: true },
      { key: "country", label: "Country", type: "text", list: true },
      { key: "notes", label: "Notes", type: "textarea", full: true },
    ],
  },
  reviews: {
    key: "reviews",
    model: "review",
    title: "All Reviews",
    singular: "review",
    description: "Every review across platforms. Manual records are labelled; only synced or checked reviews are marked verified.",
    search: ["reviewerName", "companyName", "content", "title"],
    sort: { field: "publishedAt", dir: "desc" },
    demo: true,
    softDelete: true,
    perm: "records.write",
    detail: "/reviews",
    fields: [
      { key: "reviewerName", label: "Reviewer", type: "text", required: true, list: true },
      { key: "companyName", label: "Company", type: "text" },
      { key: "platform", label: "Platform", type: "select", options: platformOpts, required: true, filter: true, list: true },
      { key: "rating", label: "Rating", type: "rating", list: true },
      { key: "title", label: "Title", type: "text" },
      { key: "content", label: "Review", type: "textarea", full: true, list: true },
      { key: "url", label: "Original review URL", type: "url" },
      { key: "publishedAt", label: "Published", type: "date", list: true },
      { key: "source", label: "Import source", type: "select", options: o("manual", "csv", "api"), filter: true },
      { key: "verification", label: "Verification", type: "select", options: o("unverified", "verified", "synced"), filter: true, list: true, hint: "Verified only after you checked it on the platform, or it came from an authorised sync." },
      { key: "sentiment", label: "Sentiment", type: "select", options: SENT, filter: true },
      { key: "service", label: "Service", type: "text" },
      { key: "project", label: "Project", type: "text" },
      { key: "responseStatus", label: "Response", type: "select", options: o("none", "draft", "responded"), filter: true, list: true },
      { key: "assignee", label: "Assigned to", type: "text" },
      { key: "flagged", label: "Needs attention", type: "bool", filter: true },
      { key: "tags", label: "Tags", type: "tags" },
      { key: "internalNotes", label: "Internal notes", type: "textarea", full: true },
    ],
  },
  feedback: {
    key: "feedback",
    model: "customerFeedback",
    title: "Feedback Management",
    singular: "feedback",
    description: "Private feedback submitted on review pages. Every customer still sees every public review option.",
    search: ["body"],
    sort: { field: "createdAt", dir: "desc" },
    demo: true,
    perm: "records.write",
    fields: [
      { key: "body", label: "Feedback", type: "textarea", required: true, list: true, full: true },
      { key: "rating", label: "Rating", type: "rating", list: true },
      { key: "sentiment", label: "Sentiment", type: "select", options: SENT, filter: true, list: true },
      { key: "status", label: "Status", type: "select", options: o("new", "acknowledged", "resolved"), filter: true, list: true },
    ],
  },
  testimonials: {
    key: "testimonials",
    model: "testimonial",
    title: "Testimonials",
    singular: "testimonial",
    description: "Written, audio and video testimonials with publication consent.",
    search: ["name", "companyName", "body"],
    sort: { field: "createdAt", dir: "desc" },
    demo: true,
    perm: "records.write",
    detail: "/testimonials",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "designation", label: "Designation", type: "text" },
      { key: "companyName", label: "Company", type: "text", list: true },
      { key: "project", label: "Project", type: "text" },
      { key: "type", label: "Type", type: "select", options: o("written", "video", "audio"), filter: true, list: true },
      { key: "body", label: "Testimonial", type: "textarea", full: true, list: true, hint: "Edit only for spelling; never change the meaning." },
      { key: "status", label: "Status", type: "select", options: o("pending", "approved", "rejected"), filter: true, list: true },
      { key: "featured", label: "Featured", type: "bool", filter: true },
    ],
  },
  templates: {
    key: "templates",
    model: "communicationTemplate",
    title: "Message Templates",
    singular: "template",
    description: "Variables: {{first_name}} {{company_name}} {{service_name}} {{review_link}} {{account_manager}} {{brand_name}}",
    search: ["name", "body"],
    sort: { field: "name", dir: "asc" },
    demo: true,
    perm: "records.write",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "channel", label: "Channel", type: "select", options: o("whatsapp", "email", "sms"), required: true, filter: true, list: true },
      { key: "purpose", label: "Purpose", type: "select", options: o("request", "reminder", "thank_you", "other"), filter: true, list: true },
      { key: "subject", label: "Email subject", type: "text", full: true },
      { key: "body", label: "Message", type: "textarea", required: true, full: true },
      { key: "approval", label: "WhatsApp approval", type: "select", options: o("not_required", "pending", "approved", "rejected"), list: true, hint: "Automated WhatsApp sends need a Meta-approved template." },
    ],
  },
  mentions: {
    key: "mentions",
    model: "brandMention",
    title: "Brand Mentions",
    singular: "mention",
    description: "Where MADVERT LABS is talked about. Add manually, import CSV, or connect a data provider.",
    search: ["sourceName", "sourceUrl", "excerpt"],
    sort: { field: "createdAt", dir: "desc" },
    demo: true,
    perm: "intel.write",
    fields: [
      { key: "sourceName", label: "Source", type: "text", required: true, list: true },
      { key: "sourceUrl", label: "URL", type: "url", required: true, list: true },
      { key: "excerpt", label: "Excerpt", type: "textarea", full: true },
      { key: "mentionedAt", label: "Date", type: "date", list: true },
      { key: "category", label: "Category", type: "select", options: o("editorial", "news", "directory", "blog", "industry", "podcast", "youtube", "social", "reddit", "quora", "partner", "ai_citation"), filter: true, list: true },
      { key: "linked", label: "Linked", type: "bool", filter: true, list: true },
      { key: "sentiment", label: "Sentiment", type: "select", options: SENT, filter: true },
      { key: "verification", label: "Verification", type: "select", options: o("unverified", "verified"), filter: true, list: true },
      { key: "discovery", label: "Discovered via", type: "select", options: o("manual", "csv", "search_api", "alert", "provider") },
      { key: "opportunity", label: "Opportunity", type: "select", options: o("none", "request_link", "respond", "amplify", "done"), filter: true, list: true },
    ],
  },
  backlinks: {
    key: "backlinks",
    model: "backlink",
    title: "Backlinks",
    singular: "backlink",
    description: "Links pointing to your site. Only links checked as live are reported as real.",
    search: ["referringDomain", "sourceUrl", "anchorText"],
    sort: { field: "createdAt", dir: "desc" },
    demo: true,
    perm: "intel.write",
    fields: [
      { key: "referringDomain", label: "Referring domain", type: "text", required: true, list: true },
      { key: "sourceUrl", label: "Source URL", type: "url", required: true },
      { key: "targetUrl", label: "Target page", type: "url", required: true, list: true },
      { key: "anchorText", label: "Anchor", type: "text", list: true },
      { key: "rel", label: "Attribute", type: "select", options: o("follow", "nofollow", "sponsored", "ugc"), filter: true, list: true },
      { key: "status", label: "Status", type: "select", options: o("unverified", "live", "lost"), filter: true, list: true },
      { key: "firstSeenAt", label: "First seen", type: "date" },
      { key: "lastVerifiedAt", label: "Last verified", type: "date", list: true },
      { key: "authority", label: "Authority", type: "number", list: true },
      { key: "authoritySource", label: "Authority source", type: "text", hint: "e.g. Ahrefs DR, Semrush AS" },
      { key: "relevance", label: "Relevance", type: "select", options: o("high", "medium", "low") },
      { key: "contactPerson", label: "Contact", type: "text" },
      { key: "outreach", label: "Outreach", type: "select", options: o("none", "planned", "contacted", "won", "lost") },
    ],
  },
  pr: {
    key: "pr",
    model: "prOpportunity",
    title: "Digital PR",
    singular: "opportunity",
    description: "Guest articles, podcasts, partnerships and awards.",
    search: ["title", "outlet", "notes"],
    sort: { field: "createdAt", dir: "desc" },
    demo: true,
    perm: "intel.write",
    fields: [
      { key: "title", label: "Opportunity", type: "text", required: true, list: true },
      { key: "type", label: "Type", type: "select", options: o("digital_pr", "guest_article", "partnership", "podcast", "award"), filter: true, list: true },
      { key: "outlet", label: "Outlet", type: "text", list: true },
      { key: "url", label: "URL", type: "url" },
      { key: "contact", label: "Contact", type: "text" },
      { key: "status", label: "Status", type: "select", options: o("idea", "pitched", "in_progress", "published", "declined"), filter: true, list: true },
      { key: "dueAt", label: "Due", type: "date", list: true },
      { key: "notes", label: "Notes", type: "textarea", full: true },
    ],
  },
  competitors: {
    key: "competitors",
    model: "competitor",
    title: "Competitors",
    singular: "competitor",
    description: "Businesses you compare against.",
    search: ["name", "website"],
    sort: { field: "name", dir: "asc" },
    demo: true,
    perm: "intel.write",
    detail: "/competitors",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "website", label: "Website", type: "url", list: true },
      { key: "notes", label: "Notes", type: "textarea", full: true },
    ],
  },
  prompts: {
    key: "prompts",
    model: "aiPrompt",
    title: "AI Prompt Tracker",
    singular: "prompt",
    description: "Questions buyers ask AI assistants. Record how each platform answers them.",
    search: ["prompt", "category", "market"],
    sort: { field: "priority", dir: "asc" },
    demo: true,
    perm: "intel.write",
    detail: "/ai/prompts",
    fields: [
      { key: "prompt", label: "Prompt", type: "text", required: true, list: true, full: true },
      { key: "category", label: "Category", type: "text", list: true, filter: false },
      { key: "market", label: "Market", type: "text", list: true },
      { key: "priority", label: "Priority (1 high)", type: "number", list: true },
      { key: "active", label: "Active", type: "bool", filter: true, list: true },
    ],
  },
  tasks: {
    key: "tasks",
    model: "task",
    title: "Tasks",
    singular: "task",
    description: "Follow-ups, verifications and to-dos for the team.",
    search: ["title", "description", "assignee"],
    sort: { field: "dueAt", dir: "asc" },
    demo: true,
    perm: "records.write",
    fields: [
      { key: "title", label: "Task", type: "text", required: true, list: true, full: true },
      { key: "description", label: "Details", type: "textarea", full: true },
      { key: "status", label: "Status", type: "select", options: o("open", "in_progress", "done"), filter: true, list: true },
      { key: "priority", label: "Priority", type: "select", options: o("low", "normal", "high"), filter: true, list: true },
      { key: "assignee", label: "Assignee", type: "text", list: true },
      { key: "dueAt", label: "Due", type: "date", list: true },
    ],
  },
  segments: {
    key: "segments",
    model: "segment",
    title: "Customer Segments",
    singular: "segment",
    description: "Saved contact filters for campaigns.",
    search: ["name", "description"],
    sort: { field: "createdAt", dir: "desc" },
    demo: true,
    perm: "records.write",
    detail: "/segments",
    fields: [
      { key: "name", label: "Name", type: "text", required: true, list: true },
      { key: "description", label: "Description", type: "textarea", list: true, full: true },
    ],
  },
};

export const AI_PLATFORM_OPTS: Opt[] = AI_PLATFORMS.map((p) => ({ value: p.key, label: p.label }));
