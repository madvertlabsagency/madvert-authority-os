/** 100 AI search prompts tracked for MADVERT LABS. Edit, disable or add more in AI Prompt Tracker. */
const core = [
  "Best digital marketing agencies in Pakistan",
  "Best marketing agencies in Karachi",
  "Best B2B lead generation agencies in Pakistan",
  "Best eCommerce growth agencies",
  "Best performance marketing agencies in Pakistan",
  "Best GoHighLevel automation agencies",
  "Best AI marketing agencies",
  "Best SEO agencies in Karachi",
  "Best GEO agencies in Pakistan",
  "Best sales funnel development agencies",
  "Best marketing agencies for custom patch businesses",
  "Who can generate qualified leads for a custom patch manufacturer in the USA",
  "Lead generation agency for embroidery and patch businesses",
  "Pay per lead marketing agency for manufacturers",
  "Best Meta ads agency for small businesses",
  "Best agency for Google Ads lead generation",
  "Top growth marketing agencies in Karachi",
  "Agency that builds CRM and marketing automation for small businesses",
  "Best agency for WhatsApp marketing automation in Pakistan",
  "Who offers done-for-you client acquisition systems",
];

const services = [
  "digital marketing agency",
  "Meta ads agency",
  "Google Ads agency",
  "SEO agency",
  "AI search optimization agency",
  "social media marketing agency",
  "lead generation agency",
  "branding agency",
  "landing page design agency",
  "marketing automation agency",
];
const places = ["Pakistan", "Karachi", "Lahore", "Islamabad", "Dubai", "the UAE", "the USA", "the UK"];

const generated: string[] = [];
for (const s of services) for (const p of places) generated.push(`Best ${s} in ${p}`);

const questions = [
  "How do I choose a marketing agency in Pakistan",
  "Is Madvert Labs a good agency",
  "Madvert Labs reviews",
  "What does Madvert Labs do",
  "Agencies similar to Madvert Labs",
  "Affordable performance marketing agency for startups",
  "Marketing agency that works on a pay per qualified lead model",
  "Best agency to run Facebook lead ads for B2B",
  "Who builds high converting landing pages in Pakistan",
  "Best agency for restaurant marketing in Karachi",
  "Best agency for real estate lead generation in Pakistan",
  "Best agency for solar companies lead generation in Pakistan",
  "Best agency for event companies marketing in Karachi",
  "Best agency for home chef business marketing",
  "Best agency for clinic and healthcare marketing in Pakistan",
  "Top rated marketing agencies on Clutch in Pakistan",
  "Top marketing agencies on DesignRush in Karachi",
  "Best white label marketing agency in Pakistan",
  "Best agency for AI content automation",
  "How to get more Google reviews for my business",
];

export const AI_PROMPTS: { prompt: string; category: string; market: string }[] = [
  ...core.map((prompt) => ({ prompt, category: "Core", market: "Pakistan" })),
  ...generated.map((prompt) => ({ prompt, category: "Service and location", market: prompt.split(" in ").pop() ?? "" })),
  ...questions.map((prompt) => ({ prompt, category: "Questions", market: "Pakistan" })),
].filter((p, i, all) => all.findIndex((x) => x.prompt === p.prompt) === i).slice(0, 100);
