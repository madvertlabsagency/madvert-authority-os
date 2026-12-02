/**
 * Demo Mode data. Everything here is fictional and stored with isDemo = true.
 * It never mixes with real records: dashboards filter it out when Demo Mode is off, and
 * Settings → Demo data deletes all of it in one action.
 */
import { createHash, randomBytes } from "node:crypto";
import type { PrismaClient } from "../../generated/prisma/client";
import { AI_PLATFORMS, PIPELINE_STAGES } from "../defaults";

let seed = 42;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const daysAgo = (d: number) => new Date(Date.now() - d * 86400000 - Math.floor(rnd() * 86400000));

const FIRST = ["Ayesha", "Bilal", "Hamza", "Sana", "Omar", "Zainab", "Fahad", "Maria", "Daniel", "Sarah", "Ali", "Hira", "Kamran", "Noor", "James", "Fatima", "Usman", "Laila", "Imran", "Emma", "Rizwan", "Amna", "Tariq", "Sophie", "Haris"];
const LAST = ["Khan", "Siddiqui", "Malik", "Qureshi", "Sheikh", "Ahmed", "Raza", "Baig", "Carter", "Hughes", "Iqbal", "Mirza", "Chaudhry", "Farooq", "Bennett"];
const COMPANIES = ["Demo Bakery Co", "Sample Solar Systems", "Example Events Studio", "Placeholder Patches Inc", "Trial Realty Group", "Mock Medical Clinic", "Fictional Fashion House", "Sample Coffee Roasters", "Demo Logistics", "Example Furniture Works", "Test Fitness Club", "Sample Dental Care"];
const SERVICES = ["Meta Ads", "Google Ads", "SEO", "Lead generation", "Social media management", "Website", "Branding", "CRM automation"];
const PLATFORMS = ["google_business", "google_business", "google_business", "clutch", "facebook", "goodfirms", "designrush", "trustpilot"];
const POSITIVE = [
  "The team understood our business quickly and the campaigns started bringing enquiries within the first month.",
  "Very responsive and transparent. Weekly reports were clear and we always knew where the budget went.",
  "Our new landing page looks premium and converts far better than the old site.",
  "They set up our CRM and WhatsApp follow-ups, which saved our sales team hours every week.",
  "Creative work was strong and they kept improving the ads based on results.",
];
const NEUTRAL = ["Good work overall. Onboarding took longer than expected but communication improved.", "Results were steady. Would like more frequent calls."];
const NEGATIVE = ["Delivery on the first creatives was slower than promised. The team fixed it after we raised it."];

export async function seedDemo(db: PrismaClient, workspaceId: string) {
  seed = 42;
  const W = { workspaceId, isDemo: true } as const;

  const companies = [];
  for (const name of COMPANIES) companies.push(await db.company.create({ data: { ...W, name, industry: pick(["Food", "Energy", "Events", "Manufacturing", "Real estate", "Healthcare", "Retail"]), country: pick(["Pakistan", "Pakistan", "United States", "UAE"]) } }));

  const contacts = [];
  for (let i = 0; i < 25; i++) {
    const company = companies[i % companies.length];
    const stage = PIPELINE_STAGES[Math.floor(rnd() * PIPELINE_STAGES.length)].key;
    const first = FIRST[i];
    contacts.push(
      await db.contact.create({
        data: {
          ...W,
          firstName: first,
          lastName: pick(LAST),
          email: `${first.toLowerCase()}.demo${i}@example.com`,
          phone: `+92 300 000${String(1000 + i).slice(-4)}`,
          whatsapp: `+92 300 000${String(1000 + i).slice(-4)}`,
          companyId: company.id,
          country: company.country,
          preferredChannel: pick(["whatsapp", "whatsapp", "email"]),
          services: [pick(SERVICES), pick(SERVICES)].filter((v, j, a) => a.indexOf(v) === j),
          projectName: `${pick(SERVICES)} project`,
          projectCompletedAt: daysAgo(10 + i * 3),
          accountManager: pick(["Usama", "Account Manager A", "Account Manager B"]),
          status: pick(["active", "completed", "completed"]),
          reviewStatus: stage,
          lastContactedAt: daysAgo(i),
          nextFollowUpAt: rnd() > 0.6 ? new Date(Date.now() + Math.floor(rnd() * 7) * 86400000) : null,
          tags: [pick(["vip", "retainer", "pilot", "referral"]), "demo"],
          optedOut: stage === "opted_out",
          consents: { create: [{ channel: "whatsapp", granted: stage !== "opted_out", source: "manual", note: "Demo record" }, { channel: "email", granted: true, source: "manual", note: "Demo record" }] },
        },
      }),
    );
  }

  for (let i = 0; i < 40; i++) {
    const c = contacts[i % contacts.length];
    const r = rnd();
    const rating = r > 0.15 ? 5 : r > 0.07 ? 4 : r > 0.03 ? 3 : 2;
    const content = rating >= 4 ? pick(POSITIVE) : rating === 3 ? pick(NEUTRAL) : pick(NEGATIVE);
    await db.review.create({
      data: {
        ...W,
        contactId: c.id,
        reviewerName: `${c.firstName} ${c.lastName ?? ""}`.trim(),
        companyName: companies[i % companies.length].name,
        platform: pick(PLATFORMS),
        rating,
        content,
        publishedAt: daysAgo(Math.floor(rnd() * 180)),
        source: pick(["manual", "csv"]),
        verification: pick(["verified", "unverified", "verified"]),
        sentiment: rating >= 4 ? "positive" : rating === 3 ? "neutral" : "negative",
        service: pick(SERVICES),
        responseStatus: pick(["none", "responded", "draft"]),
        flagged: rating <= 3,
      },
    });
  }

  const page = await db.reviewPage.findFirst({ where: { workspaceId, slug: "madvert-labs" } });
  const campaigns = [];
  for (const [name, status] of [["Q4 completed projects", "active"], ["Clutch push for retainers", "completed"], ["Google reviews: pilot clients", "scheduled"]] as const)
    campaigns.push(await db.reviewCampaign.create({ data: { ...W, name, status, channel: pick(["whatsapp", "email"]), pageId: page?.id, destinations: ["google_business", "clutch"], sendAt: daysAgo(20), objective: "Collect honest reviews from recently completed projects" } }));

  for (const [i, c] of contacts.entries()) {
    const camp = campaigns[i % campaigns.length];
    await db.campaignMember.create({ data: { campaignId: camp.id, contactId: c.id, status: "added" } });
    if (c.reviewStatus === "eligible") continue;
    const token = randomBytes(18).toString("base64url");
    const req = await db.reviewRequest.create({
      data: { ...W, contactId: c.id, pageId: page?.id, campaignId: camp.id, tokenHash: createHash("sha256").update(token).digest("hex"), tokenHint: token.slice(-6), channel: c.preferredChannel, stage: c.reviewStatus, sentAt: daysAgo(15 + i), openedAt: rnd() > 0.3 ? daysAgo(12) : null },
    });
    for (const type of ["sent", "opened", "portal_visit", "platform_click"].slice(0, 1 + Math.floor(rnd() * 4)))
      await db.reviewEvent.create({ data: { ...W, requestId: req.id, type, createdAt: daysAgo(Math.floor(rnd() * 30)), data: type === "platform_click" ? { platform: pick(PLATFORMS) } : {} } });
    const conv = await db.conversation.create({ data: { ...W, contactId: c.id, channel: c.preferredChannel } });
    await db.message.create({ data: { ...W, conversationId: conv.id, contactId: c.id, requestId: req.id, channel: c.preferredChannel, body: `Assalamualaikum ${c.firstName}, thank you for trusting MADVERT LABS... (demo message)`, status: c.preferredChannel === "whatsapp" ? "manual" : pick(["delivered", "opened", "clicked"]), provider: c.preferredChannel === "whatsapp" ? "manual_whatsapp" : "resend", sentAt: daysAgo(15 + i) } });
  }

  for (let i = 0; i < 8; i++) {
    const c = contacts[i * 3];
    await db.testimonial.create({
      data: {
        ...W,
        contactId: c.id,
        type: i === 0 ? "video" : "written",
        name: `${c.firstName} ${c.lastName ?? ""}`.trim(),
        designation: pick(["Founder", "CEO", "Marketing Manager", "Owner"]),
        companyName: companies[(i * 3) % companies.length].name,
        body: pick(POSITIVE),
        status: i < 5 ? "approved" : "pending",
        featured: i < 2,
        consents: { create: [{ scope: "website", granted: true }, { scope: "social", granted: i % 2 === 0 }, { scope: "advertising", granted: false }] },
      },
    });
  }
  for (let i = 0; i < 6; i++) await db.customerFeedback.create({ data: { ...W, contactId: contacts[i].id, rating: [5, 4, 5, 3, 2, 5][i], body: [POSITIVE[0], POSITIVE[1], POSITIVE[2], NEUTRAL[0], NEGATIVE[0], POSITIVE[3]][i], sentiment: ["positive", "positive", "positive", "neutral", "negative", "positive"][i], status: i === 4 ? "new" : "acknowledged" } });

  const comps = [];
  for (const name of ["Demo Competitor Alpha", "Demo Competitor Beta", "Demo Competitor Gamma"]) {
    const c = await db.competitor.create({ data: { ...W, name, website: `https://${name.toLowerCase().replace(/\s+/g, "-")}.example.com` } });
    comps.push(c);
    for (const [metric, v] of [["reviews", 20 + rnd() * 80], ["avg_rating", 4 + rnd()], ["listings", 8 + rnd() * 20], ["mentions", 5 + rnd() * 40], ["ai_mentions", rnd() * 30], ["referring_domains", 30 + rnd() * 200]] as const)
      await db.competitorMeasurement.create({ data: { competitorId: c.id, metric, value: Math.round(v * 10) / 10, source: "Demo data", isDemo: true } });
  }

  const prompts = await db.aiPrompt.findMany({ where: { workspaceId }, take: 30 });
  for (const p of prompts)
    for (let k = 0; k < 2; k++) {
      const mentioned = rnd() > 0.72;
      await db.aiMeasurement.create({
        data: {
          ...W,
          promptId: p.id,
          platform: pick(AI_PLATFORMS).key,
          method: pick(["manual_consumer_ui", "api_model"]),
          model: "demo",
          response: "Demo response text. Replace with a real measurement.",
          brandMentioned: mentioned,
          mentionPosition: mentioned ? 1 + Math.floor(rnd() * 6) : null,
          competitorsMentioned: [pick(comps).name],
          sentiment: mentioned ? pick(["positive", "neutral"]) : null,
          measuredAt: daysAgo(Math.floor(rnd() * 60)),
          citations: { create: [{ url: "https://example.com/demo-article", domain: "example.com", title: "Demo source" }, ...(mentioned ? [{ url: "https://madvertlabs.com", domain: "madvertlabs.com", title: "MADVERT LABS", isOwned: true }] : [])] },
        },
      });
    }

  for (let i = 0; i < 12; i++)
    await db.brandMention.create({ data: { ...W, sourceUrl: `https://example.com/demo-mention-${i + 1}`, sourceName: pick(["Demo News", "Example Blog", "Sample Podcast", "Demo Directory"]), excerpt: "…MADVERT LABS was mentioned in this fictional demo article…", mentionedAt: daysAgo(i * 6), linked: rnd() > 0.5, sentiment: pick(["positive", "neutral"]), category: pick(["editorial", "blog", "directory", "podcast", "social"]), opportunity: pick(["none", "request_link", "amplify"]) } });
  for (let i = 0; i < 15; i++)
    await db.backlink.create({ data: { ...W, referringDomain: `demo-site-${i + 1}.example.com`, sourceUrl: `https://demo-site-${i + 1}.example.com/post`, targetUrl: "https://madvertlabs.com/", anchorText: pick(["Madvert Labs", "digital marketing agency Karachi", "madvertlabs.com"]), rel: pick(["follow", "nofollow"]), firstSeenAt: daysAgo(30 + i * 5), lastVerifiedAt: daysAgo(i), status: pick(["live", "live", "lost"]), authority: Math.floor(10 + rnd() * 50), authoritySource: "Demo" } });
  for (const [title, type, status] of [["Guest article: AI search for SMEs", "guest_article", "pitched"], ["Podcast: building growth systems", "podcast", "idea"], ["Partnership with a CRM vendor", "partnership", "in_progress"]] as const)
    await db.prOpportunity.create({ data: { ...W, title, type, status, outlet: "Demo outlet" } });

  for (const [title, d] of [["Add Clutch review link to review page", 1], ["Verify Google Business Profile review link", 2], ["Reply to 2-star review", 0], ["Send Q4 campaign test", 3]] as const)
    await db.task.create({ data: { ...W, title, dueAt: new Date(Date.now() + d * 86400000), priority: d === 0 ? "high" : "normal" } });
  for (const [type, title, href] of [["review", "New 5-star review on Google (demo)", "/reviews"], ["feedback", "Negative feedback needs attention (demo)", "/feedback"], ["testimonial", "New video testimonial submitted (demo)", "/testimonials"], ["backlink", "Backlink lost: demo-site-3.example.com (demo)", "/backlinks"]] as const)
    await db.notification.create({ data: { ...W, type, title, href } });
  for (let i = 0; i < 10; i++) await db.activityLog.create({ data: { ...W, actor: "Demo", action: pick(["created", "sent", "verified", "updated"]), entityType: pick(["review", "contact", "campaign", "listing"]), summary: pick(["Review request sent to Ayesha (demo)", "Review verified on Google (demo)", "Contact imported (demo)", "Listing updated (demo)"]), createdAt: daysAgo(i) } });
  await db.segment.create({ data: { ...W, name: "Completed projects, no review yet (demo)", filters: { status: "completed", reviewStatus: "eligible" } } });
  await db.widget.create({ data: { ...W, name: "Homepage carousel (demo)", type: "carousel", publicKey: randomBytes(9).toString("base64url"), platforms: [] } });
}

/** Deletes every demo record in the workspace. Real records are untouched. */
export async function clearDemo(db: PrismaClient, workspaceId: string) {
  const W = { workspaceId, isDemo: true };
  await db.$transaction([
    db.reviewEvent.deleteMany({ where: W }),
    db.message.deleteMany({ where: W }),
    db.conversation.deleteMany({ where: W }),
    db.reviewRequest.deleteMany({ where: W }),
    db.reviewCampaign.deleteMany({ where: W }),
    db.review.deleteMany({ where: W }),
    db.customerFeedback.deleteMany({ where: W }),
    db.testimonial.deleteMany({ where: W }),
    db.contact.deleteMany({ where: W }),
    db.company.deleteMany({ where: W }),
    db.aiMeasurement.deleteMany({ where: W }),
    db.competitor.deleteMany({ where: W }),
    db.brandMention.deleteMany({ where: W }),
    db.backlink.deleteMany({ where: W }),
    db.prOpportunity.deleteMany({ where: W }),
    db.task.deleteMany({ where: W }),
    db.notification.deleteMany({ where: W }),
    db.activityLog.deleteMany({ where: W }),
    db.segment.deleteMany({ where: W }),
    db.widget.deleteMany({ where: W }),
    db.report.deleteMany({ where: W }),
    db.automationRun.deleteMany({ where: W }),
    db.appSetting.upsert({ where: { workspaceId_key: { workspaceId, key: "demo_cleared" } }, create: { workspaceId, key: "demo_cleared", value: true }, update: { value: true } }),
  ]);
}
