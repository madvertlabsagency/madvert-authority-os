export type NavItem = { href: string; label: string; icon: string; keywords?: string };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Command Center", icon: "LayoutDashboard", keywords: "dashboard home" },
      { href: "/activity", label: "Activity Feed", icon: "Activity" },
      { href: "/notifications", label: "Notifications", icon: "Bell" },
    ],
  },
  {
    label: "Reputation",
    items: [
      { href: "/reputation", label: "Reputation Overview", icon: "Gauge" },
      { href: "/reviews", label: "All Reviews", icon: "Star" },
      { href: "/inbox", label: "Review Inbox", icon: "Inbox" },
      { href: "/requests", label: "Review Requests", icon: "KanbanSquare", keywords: "pipeline kanban" },
      { href: "/campaigns", label: "Review Campaigns", icon: "Megaphone" },
      { href: "/pages", label: "Review Collection Pages", icon: "PanelsTopLeft", keywords: "page builder portal" },
      { href: "/testimonials", label: "Testimonials", icon: "Quote" },
      { href: "/feedback", label: "Feedback Management", icon: "MessageSquareWarning" },
      { href: "/widgets", label: "Review Widgets", icon: "LayoutTemplate", keywords: "embed" },
    ],
  },
  {
    label: "Customer Management",
    items: [
      { href: "/contacts", label: "Contacts", icon: "Users", keywords: "crm customers" },
      { href: "/companies", label: "Companies", icon: "Building2" },
      { href: "/segments", label: "Customer Segments", icon: "Filter", keywords: "smart lists" },
      { href: "/timeline", label: "Customer Timeline", icon: "History" },
      { href: "/follow-ups", label: "Follow-Up Queue", icon: "CalendarClock" },
      { href: "/communications", label: "Communication History", icon: "MessagesSquare" },
      { href: "/journeys", label: "Customer Journeys", icon: "Route" },
    ],
  },
  {
    label: "Communication",
    items: [
      { href: "/whatsapp", label: "WhatsApp", icon: "MessageCircle" },
      { href: "/email", label: "Email", icon: "Mail" },
      { href: "/sms", label: "SMS", icon: "Smartphone" },
      { href: "/templates", label: "Message Templates", icon: "FileText" },
      { href: "/conversations", label: "Conversations", icon: "MessagesSquare" },
      { href: "/automations", label: "Automation Builder", icon: "Workflow" },
    ],
  },
  {
    label: "Brand Authority",
    items: [
      { href: "/listings", label: "Business Listings", icon: "ListChecks" },
      { href: "/directory", label: "Directory Opportunities", icon: "Compass" },
      { href: "/brand", label: "Brand Profile Manager", icon: "BadgeCheck" },
      { href: "/mentions", label: "Brand Mentions", icon: "AtSign" },
      { href: "/citations", label: "Citations", icon: "MapPin", keywords: "nap consistency" },
      { href: "/backlinks", label: "Backlinks", icon: "Link2" },
      { href: "/pr", label: "Digital PR", icon: "Newspaper" },
    ],
  },
  {
    label: "AI SEO Intelligence",
    items: [
      { href: "/ai", label: "AI Visibility Overview", icon: "Sparkles", keywords: "geo aeo" },
      { href: "/ai/prompts", label: "AI Prompt Tracker", icon: "MessageSquareText" },
      { href: "/ai/citations", label: "AI Citation Tracker", icon: "Quote" },
      { href: "/competitors", label: "Competitor Intelligence", icon: "Swords" },
      { href: "/keywords", label: "Keyword Opportunities", icon: "Target" },
      { href: "/audit", label: "SEO & AEO Audit", icon: "ScanSearch" },
      { href: "/content", label: "Content Authority", icon: "BookOpenText" },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/tasks", label: "Tasks", icon: "CheckSquare" },
      { href: "/reports", label: "Reports", icon: "FileBarChart" },
      { href: "/team", label: "Team Members", icon: "UserCog" },
      { href: "/workspaces", label: "Client Workspaces", icon: "Boxes" },
      { href: "/integrations", label: "Integrations", icon: "Plug" },
      { href: "/settings", label: "Settings", icon: "Settings" },
    ],
  },
];

export const ALL_NAV = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label })));
