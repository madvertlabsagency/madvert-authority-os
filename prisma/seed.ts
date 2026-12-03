/**
 * Idempotent seed. Safe to run on every deploy.
 *  - Roles, permissions and the global platform directory are upserted.
 *  - The MADVERT LABS workspace, admin user, business profile, listings, review page, templates,
 *    default automation and the 100 AI prompts are created once (real records, isDemo = false).
 *  - Demo data (isDemo = true) is created once, unless SEED_DEMO=false or it was cleared from Settings.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { DEFAULT_AUTOMATION, DEFAULT_TEMPLATES } from "../src/lib/defaults";
import { DIRECTORY, MADVERT_VERIFIED } from "../src/lib/directory";
import { AI_PROMPTS } from "../src/lib/prompts";
import { PERMISSIONS, ROLES } from "../src/lib/roles";
import { seedDemo } from "../src/lib/server/demo-data";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL! }) });

async function main() {
  for (const r of ROLES) await db.role.upsert({ where: { id: r.id }, create: { id: r.id, name: r.name, description: r.description, rank: r.rank }, update: { name: r.name, description: r.description, rank: r.rank } });
  for (const [id, p] of Object.entries(PERMISSIONS)) {
    await db.permission.upsert({ where: { id }, create: { id, description: p.description }, update: { description: p.description } });
    for (const r of ROLES.filter((x) => x.rank >= p.rank)) await db.rolePermission.upsert({ where: { roleId_permissionId: { roleId: r.id, permissionId: id } }, create: { roleId: r.id, permissionId: id }, update: {} });
  }
  for (const d of DIRECTORY) {
    const data = { name: d.name, category: d.category, homepage: d.homepage, registrationUrl: d.registrationUrl ?? null, countryEligibility: d.countryEligibility, pricing: d.pricing, supportsReviews: d.supportsReviews, reviewMechanism: d.reviewMechanism ?? null, verification: d.verification ?? null, defaultPriority: d.priority, notes: d.notes ?? null, source: "Authority OS catalogue (Dec 2026)" };
    await db.platformDirectory.upsert({ where: { key: d.key }, create: { key: d.key, ...data }, update: data });
  }

  let ws = await db.workspace.findUnique({ where: { slug: "madvert-labs" } });
  if (!ws) {
    ws = await db.workspace.create({ data: { name: "MADVERT LABS", slug: "madvert-labs", demoMode: true, testMode: true } });
    console.log("Created workspace MADVERT LABS");
  }

  const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || "";
  if (email && password.length >= 10) {
    const user = await db.user.upsert({ where: { email }, create: { email, name: process.env.ADMIN_NAME || "Usama Abbas Dahri", passwordHash: await bcrypt.hash(password, 12), isSuperAdmin: true }, update: {} });
    await db.workspaceMember.upsert({ where: { workspaceId_userId: { workspaceId: ws.id, userId: user.id } }, create: { workspaceId: ws.id, userId: user.id, role: "owner", title: "Founder & CEO" }, update: {} });
  } else if (!(await db.user.count())) {
    console.warn("ADMIN_EMAIL / ADMIN_PASSWORD (min 10 chars) not set: no admin user created.");
  }

  await db.businessProfile.upsert({
    where: { workspaceId: ws.id },
    update: {},
    create: {
      workspaceId: ws.id,
      companyName: "MADVERT LABS",
      legalName: null,
      tagline: "Beyond Advertising. We Build Growth Systems.",
      shortDescription: "Digital marketing and growth systems agency in Karachi, Pakistan.",
      description:
        "MADVERT LABS is a digital marketing and growth systems agency based in Karachi, Pakistan. We combine customer acquisition, creative, CRM and automation under one team: Meta Ads, Google Ads, lead generation, SEO and AI search visibility, branding, social media management, websites and apps.",
      website: "https://madvertlabs.com",
      email: "team@madvertlabs.com",
      phone: "+92 322 2568703",
      address: "Building No 93-A, 4th Floor, Midway Commercial, Bahria Town",
      city: "Karachi",
      country: "Pakistan",
      postalCode: "75340",
      brandColors: ["#00B4FF", "#00E5FF", "#795CFF", "#080D18"],
      founderName: "Usama Abbas Dahri",
      founderTitle: "Founder & CEO",
      foundingYear: 2024,
      services: ["Meta Ads", "Google Ads", "Lead generation", "SEO", "AI search visibility (GEO/AEO)", "Branding", "Social media management", "Creative production", "Websites and landing pages", "CRM and automation"],
      serviceCategories: ["Performance marketing", "SEO and AEO", "Branding", "Web development", "Marketing automation"],
      industries: ["Custom patches and embroidery", "Events", "Food and home chefs", "Solar", "Real estate", "eCommerce"],
      markets: ["Pakistan", "United States", "United Arab Emirates", "United Kingdom"],
      socialProfiles: [
        { platform: "LinkedIn", url: "https://www.linkedin.com/company/madvert-labs/", verified: true },
        { platform: "Instagram", url: "https://www.instagram.com/madvertlabsofficial/", verified: true },
        { platform: "DesignRush", url: "https://www.designrush.com/agency/profile/madvert-labs", verified: true },
      ],
      descriptions: [
        { label: "Directory short (160)", limit: 160, text: "Karachi-based digital marketing and growth systems agency: Meta and Google Ads, lead generation, SEO, AI search visibility, branding and automation." },
        { label: "Directory long (750)", limit: 750, text: "MADVERT LABS builds growth systems for established businesses. One team runs customer acquisition (Meta Ads, Google Ads, lead generation), creative and content, websites and landing pages, CRM and marketing automation, and SEO with AI search visibility. Based in Karachi, Pakistan, we work with clients in Pakistan, the United States, the UAE and the UK." },
      ],
    },
  });

  // Listings: one record per platform; verified facts from MADVERT_VERIFIED, nothing invented.
  const platforms = await db.platformDirectory.findMany();
  for (const p of platforms) {
    const v = MADVERT_VERIFIED[p.key];
    await db.businessListing.upsert({
      where: { workspaceId_platformId: { workspaceId: ws.id, platformId: p.id } },
      update: {},
      create: {
        workspaceId: ws.id,
        platformId: p.id,
        status: v?.status ?? "not_started",
        verification: v?.verification ?? "unverified",
        profileUrl: v?.profileUrl ?? null,
        reviewUrl: v?.reviewUrl ?? null,
        registrationUrl: p.registrationUrl,
        priority: p.defaultPriority,
        completion: v?.verification === "verified" ? 80 : v ? 40 : 0,
        lastVerifiedAt: v?.verification === "verified" ? new Date("2026-12-02T12:00:00Z") : null,
        notes: v?.notes ?? null,
      },
    });
  }

  if (!(await db.reviewPage.findFirst({ where: { workspaceId: ws.id, slug: "madvert-labs" } }))) {
    await db.reviewPage.create({
      data: {
        workspaceId: ws.id,
        name: "MADVERT LABS reviews",
        slug: "madvert-labs",
        template: "premium_gradient",
        headline: "Your Experience Matters.",
        subtext: "Share your honest experience with MADVERT LABS and help other businesses make informed decisions.",
        platforms: {
          create: [
            { platform: "google_business", label: "Review us on Google", url: "", enabled: false, position: 0 },
            { platform: "clutch", label: "Review us on Clutch", url: "", enabled: false, position: 1 },
            { platform: "designrush", label: "Review us on DesignRush", url: "https://www.designrush.com/agency/profile/madvert-labs", enabled: true, position: 2 },
            { platform: "goodfirms", label: "Review us on GoodFirms", url: "", enabled: false, position: 3 },
            { platform: "facebook", label: "Recommend us on Facebook", url: "", enabled: false, position: 4 },
            { platform: "trustpilot", label: "Review us on Trustpilot", url: "https://www.trustpilot.com/review/madvertlabs.com", enabled: false, position: 5 },
          ],
        },
      },
    });
  }

  // Google review link supplied by the MADVERT LABS owner. Only filled in while the URL is still empty,
  // so a link edited later in Review Collection Pages is never overwritten.
  const reviewPage = await db.reviewPage.findFirst({ where: { workspaceId: ws.id, slug: "madvert-labs" } });
  if (reviewPage) {
    const g = await db.reviewPagePlatform.findFirst({ where: { pageId: reviewPage.id, platform: "google_business" } });
    if (g && !g.url) await db.reviewPagePlatform.update({ where: { id: g.id }, data: { url: "https://share.google/tivHU8LWoM6MHaogr", enabled: true, position: 0 } });
  }

  if (!(await db.communicationTemplate.count({ where: { workspaceId: ws.id, isDemo: false } })))
    await db.communicationTemplate.createMany({ data: DEFAULT_TEMPLATES.map((t) => ({ ...t, workspaceId: ws!.id, approval: t.channel === "whatsapp" ? "pending" : "not_required" })) });

  if (!(await db.automation.count({ where: { workspaceId: ws.id, isDemo: false } })))
    await db.automation.create({ data: { workspaceId: ws.id, name: DEFAULT_AUTOMATION.name, trigger: DEFAULT_AUTOMATION.trigger, active: false, steps: { create: DEFAULT_AUTOMATION.steps.map((s, i) => ({ position: i, type: s.type, config: s.config })) } } });

  for (const p of AI_PROMPTS) await db.aiPrompt.upsert({ where: { workspaceId_prompt: { workspaceId: ws.id, prompt: p.prompt } }, create: { workspaceId: ws.id, ...p }, update: {} });

  const cleared = await db.appSetting.findUnique({ where: { workspaceId_key: { workspaceId: ws.id, key: "demo_cleared" } } });
  if (process.env.SEED_DEMO !== "false" && !cleared && !(await db.contact.count({ where: { workspaceId: ws.id, isDemo: true } }))) {
    await seedDemo(db, ws.id);
    console.log("Seeded demo data");
  }
  void createHash;
  void randomBytes;
  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
