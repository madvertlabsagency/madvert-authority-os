/**
 * Business listing and brand presence catalogue.
 *
 * Rules for this file:
 *  - `homepage` is the platform's well-known public homepage. Where we are not certain of the official
 *    domain (several Pakistan directories), it is left empty and the record says "Verification Required".
 *  - Registration and review URLs are only filled where the path is stable and widely documented.
 *    Everything is editable in the admin panel; verify before relying on any link.
 *  - Country eligibility is "Verification Required" unless the platform is known to accept businesses worldwide.
 */
export type DirectorySeed = {
  key: string;
  name: string;
  category: "agency_directory" | "business_directory" | "social" | "pakistan_directory" | "review_platform" | "knowledge";
  homepage: string;
  registrationUrl?: string;
  countryEligibility: string;
  pricing: "free" | "freemium" | "paid" | "unknown";
  supportsReviews: boolean;
  reviewMechanism?: string;
  verification?: string;
  priority: 1 | 2 | 3 | 4 | 5;
  notes?: string;
};

const VR = "Verification Required";

export const DIRECTORY: DirectorySeed[] = [
  // Agency directories
  { key: "clutch", name: "Clutch", category: "agency_directory", homepage: "https://clutch.co", registrationUrl: "https://clutch.co/get-listed", countryEligibility: "Global (Pakistan listings exist)", pricing: "freemium", supportsReviews: true, reviewMechanism: "Verified client reviews collected by Clutch (online form or phone interview). Share the review link from your Clutch dashboard.", priority: 1 },
  { key: "the_manifest", name: "The Manifest", category: "agency_directory", homepage: "https://themanifest.com", countryEligibility: "Global", pricing: "freemium", supportsReviews: true, reviewMechanism: "Operated by the Clutch group; reviews are shared with Clutch. Verify the current workflow before sending clients a separate link.", priority: 2 },
  { key: "goodfirms", name: "GoodFirms", category: "agency_directory", homepage: "https://www.goodfirms.co", countryEligibility: "Global", pricing: "freemium", supportsReviews: true, reviewMechanism: "Clients submit reviews through the GoodFirms review form linked from the company profile.", priority: 1 },
  { key: "designrush", name: "DesignRush", category: "agency_directory", homepage: "https://www.designrush.com", countryEligibility: "Global (Madvert Labs profile exists)", pricing: "freemium", supportsReviews: true, reviewMechanism: "Reviews are left on the agency profile page.", priority: 1 },
  { key: "sortlist", name: "Sortlist", category: "agency_directory", homepage: "https://www.sortlist.com", countryEligibility: VR, pricing: "freemium", supportsReviews: true, priority: 2 },
  { key: "techbehemoths", name: "TechBehemoths", category: "agency_directory", homepage: "https://techbehemoths.com", countryEligibility: "Global (Pakistan listings exist)", pricing: "freemium", supportsReviews: true, priority: 2 },
  { key: "agency_spotter", name: "Agency Spotter", category: "agency_directory", homepage: "https://www.agencyspotter.com", countryEligibility: VR, pricing: "freemium", supportsReviews: true, priority: 3 },
  { key: "techreviewer", name: "TechReviewer", category: "agency_directory", homepage: "https://techreviewer.co", countryEligibility: VR, pricing: "freemium", supportsReviews: true, priority: 3 },
  { key: "selectedfirms", name: "SelectedFirms", category: "agency_directory", homepage: "https://selectedfirms.co", countryEligibility: VR, pricing: "freemium", supportsReviews: true, priority: 3 },
  { key: "superbcompanies", name: "SuperbCompanies", category: "agency_directory", homepage: "https://superbcompanies.com", countryEligibility: VR, pricing: "freemium", supportsReviews: true, priority: 4 },
  { key: "topdevelopers", name: "TopDevelopers.co", category: "agency_directory", homepage: "https://www.topdevelopers.co", countryEligibility: VR, pricing: "freemium", supportsReviews: true, priority: 4 },
  { key: "10bestdesign", name: "10 Best Design", category: "agency_directory", homepage: "https://www.10bestdesign.com", countryEligibility: VR, pricing: "freemium", supportsReviews: false, priority: 4 },
  { key: "upcity", name: "UpCity", category: "agency_directory", homepage: "https://upcity.com", countryEligibility: "Primarily U.S. businesses. " + VR, pricing: "freemium", supportsReviews: true, priority: 4 },
  { key: "g2", name: "G2", category: "review_platform", homepage: "https://www.g2.com", countryEligibility: "Global (services categories)", pricing: "freemium", supportsReviews: true, priority: 3, notes: "Mostly software; check whether a services listing fits." },
  { key: "hubspot_solutions", name: "HubSpot Solutions Directory", category: "agency_directory", homepage: "https://ecosystem.hubspot.com/marketplace/solutions", countryEligibility: "HubSpot partners only", pricing: "paid", supportsReviews: true, priority: 5 },

  // Business directories and review platforms
  { key: "google_business", name: "Google Business Profile", category: "business_directory", homepage: "https://www.google.com/business/", registrationUrl: "https://business.google.com/create", countryEligibility: "Global, includes Pakistan", pricing: "free", supportsReviews: true, reviewMechanism: "Use the 'Ask for reviews' short link from your Business Profile; customers need a Google account.", verification: "Postcard, phone, email or video verification", priority: 1 },
  { key: "bing_places", name: "Bing Places for Business", category: "business_directory", homepage: "https://www.bingplaces.com", countryEligibility: VR, pricing: "free", supportsReviews: false, notes: "Can import from Google Business Profile.", priority: 2 },
  { key: "apple_business_connect", name: "Apple Business Connect", category: "business_directory", homepage: "https://businessconnect.apple.com", countryEligibility: VR, pricing: "free", supportsReviews: false, priority: 2 },
  { key: "crunchbase", name: "Crunchbase", category: "knowledge", homepage: "https://www.crunchbase.com", countryEligibility: "Global", pricing: "freemium", supportsReviews: false, priority: 2 },
  { key: "trustpilot", name: "Trustpilot", category: "review_platform", homepage: "https://www.trustpilot.com", registrationUrl: "https://business.trustpilot.com", countryEligibility: "Global", pricing: "freemium", supportsReviews: true, reviewMechanism: "Anyone can review at trustpilot.com/review/<your-domain>; invitations available from the business account.", priority: 2 },
  { key: "yelp", name: "Yelp", category: "review_platform", homepage: "https://www.yelp.com", registrationUrl: "https://biz.yelp.com", countryEligibility: "Selected countries only. " + VR, pricing: "freemium", supportsReviews: true, reviewMechanism: "Yelp does not allow asking customers for reviews.", priority: 5 },
  { key: "foursquare", name: "Foursquare", category: "business_directory", homepage: "https://foursquare.com", countryEligibility: VR, pricing: "free", supportsReviews: false, priority: 4 },
  { key: "hotfrog", name: "Hotfrog", category: "business_directory", homepage: "https://www.hotfrog.com", countryEligibility: VR, pricing: "free", supportsReviews: false, priority: 5 },
  { key: "brownbook", name: "Brownbook", category: "business_directory", homepage: "https://www.brownbook.net", countryEligibility: VR, pricing: "free", supportsReviews: false, priority: 5 },
  { key: "wikidata", name: "Wikidata", category: "knowledge", homepage: "https://www.wikidata.org", countryEligibility: "Global (notability rules apply)", pricing: "free", supportsReviews: false, priority: 4, notes: "Only if the organisation meets Wikidata notability requirements." },

  // Social and professional profiles
  { key: "linkedin", name: "LinkedIn Company Page", category: "social", homepage: "https://www.linkedin.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 1 },
  { key: "facebook", name: "Facebook Page", category: "social", homepage: "https://www.facebook.com", countryEligibility: "Global", pricing: "free", supportsReviews: true, reviewMechanism: "Recommendations on the Page (must be enabled in Page settings).", priority: 1 },
  { key: "instagram", name: "Instagram", category: "social", homepage: "https://www.instagram.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 2 },
  { key: "youtube", name: "YouTube", category: "social", homepage: "https://www.youtube.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 2 },
  { key: "threads", name: "Threads", category: "social", homepage: "https://www.threads.net", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 4 },
  { key: "x", name: "X (Twitter)", category: "social", homepage: "https://x.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 3 },
  { key: "tiktok", name: "TikTok", category: "social", homepage: "https://www.tiktok.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 3 },
  { key: "pinterest", name: "Pinterest Business", category: "social", homepage: "https://www.pinterest.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 4 },
  { key: "reddit", name: "Reddit", category: "social", homepage: "https://www.reddit.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 4, notes: "Participate genuinely; no promotional posting or artificial endorsements." },
  { key: "quora", name: "Quora", category: "social", homepage: "https://www.quora.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 4, notes: "Answer real questions; disclose affiliation." },
  { key: "medium", name: "Medium", category: "social", homepage: "https://medium.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 4 },
  { key: "behance", name: "Behance", category: "social", homepage: "https://www.behance.net", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 3 },
  { key: "dribbble", name: "Dribbble", category: "social", homepage: "https://dribbble.com", countryEligibility: "Global", pricing: "freemium", supportsReviews: false, priority: 3 },
  { key: "github", name: "GitHub Organisation", category: "social", homepage: "https://github.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 4 },
  { key: "slideshare", name: "SlideShare", category: "social", homepage: "https://www.slideshare.net", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 5 },
  { key: "vimeo", name: "Vimeo", category: "social", homepage: "https://vimeo.com", countryEligibility: "Global", pricing: "freemium", supportsReviews: false, priority: 5 },
  { key: "substack", name: "Substack", category: "social", homepage: "https://substack.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 5 },
  { key: "producthunt", name: "Product Hunt", category: "social", homepage: "https://www.producthunt.com", countryEligibility: "Global", pricing: "free", supportsReviews: true, priority: 5, notes: "Only for genuine product launches." },
  { key: "f6s", name: "F6S", category: "knowledge", homepage: "https://www.f6s.com", countryEligibility: "Global", pricing: "free", supportsReviews: false, priority: 5 },

  // Pakistan directories: domains and eligibility must be confirmed before use.
  { key: "lookup_pk", name: "Lookup Pakistan", category: "pakistan_directory", homepage: "", countryEligibility: "Pakistan. " + VR, pricing: "unknown", supportsReviews: false, priority: 3, notes: "Official URL not confirmed. Verify the domain before listing." },
  { key: "enic_pk", name: "ENIC", category: "pakistan_directory", homepage: "", countryEligibility: "Pakistan. " + VR, pricing: "unknown", supportsReviews: false, priority: 4, notes: "Official URL not confirmed. Verify the domain before listing." },
  { key: "pakbd", name: "PakBD", category: "pakistan_directory", homepage: "", countryEligibility: "Pakistan. " + VR, pricing: "unknown", supportsReviews: false, priority: 4, notes: "Official URL not confirmed. Verify the domain before listing." },
  { key: "yellowpages_pk", name: "Yellow Pages Pakistan", category: "pakistan_directory", homepage: "", countryEligibility: "Pakistan. " + VR, pricing: "unknown", supportsReviews: false, priority: 3, notes: "Several sites use this name. Confirm which one is credible before listing." },
  { key: "businesslist_pk", name: "BusinessList Pakistan", category: "pakistan_directory", homepage: "https://www.businesslist.pk", countryEligibility: "Pakistan. " + VR, pricing: "freemium", supportsReviews: true, priority: 3 },
  { key: "rozee_pk", name: "Rozee.pk Company Profile", category: "pakistan_directory", homepage: "https://www.rozee.pk", countryEligibility: "Pakistan", pricing: "freemium", supportsReviews: false, priority: 4, notes: "Employer profile; useful for brand presence and hiring." },
  { key: "pseb", name: "PSEB Registration", category: "pakistan_directory", homepage: "https://www.pseb.org.pk", countryEligibility: "Pakistan IT and IT-enabled services companies", pricing: "paid", supportsReviews: false, priority: 3, notes: "Pakistan Software Export Board registration; check eligibility for marketing services." },
  { key: "pasha", name: "P@SHA Membership", category: "pakistan_directory", homepage: "https://www.pasha.org.pk", countryEligibility: "Pakistan", pricing: "paid", supportsReviews: false, priority: 4 },
  { key: "secp", name: "SECP Company Record", category: "pakistan_directory", homepage: "https://www.secp.gov.pk", countryEligibility: "Pakistan registered companies", pricing: "paid", supportsReviews: false, priority: 3, notes: "Registration record, not a listing site." },
];

/** Profiles verified for MADVERT LABS on 2 December 2026 (sources noted). Others need verification. */
export const MADVERT_VERIFIED: Record<string, { profileUrl?: string; reviewUrl?: string; status: string; verification: string; notes: string }> = {
  designrush: { profileUrl: "https://www.designrush.com/agency/profile/madvert-labs", status: "active", verification: "verified", notes: "Found by web search on 2 Dec 2026: Karachi, Bahria Town address, founder Usama Abbas Dahri." },
  linkedin: { profileUrl: "https://www.linkedin.com/company/madvert-labs/", status: "active", verification: "verified", notes: "Linked from madvertlabs.com." },
  instagram: { profileUrl: "https://www.instagram.com/madvertlabsofficial/", status: "active", verification: "verified", notes: "Linked from madvertlabs.com." },
  google_business: { status: "active", verification: "verification_required", notes: "Owner reports a profile with 3 reviews. Add the profile and 'Ask for reviews' links after confirming them in Google Business Profile." },
  clutch: { status: "active", verification: "verification_required", notes: "Owner reports a profile. Not found in a public search on 2 Dec 2026; paste the profile and review links from the Clutch dashboard." },
  the_manifest: { status: "active", verification: "verification_required", notes: "Owner reports a profile. Not found in a public search on 2 Dec 2026." },
  youtube: { status: "active", verification: "verification_required", notes: "Owner reports a channel. Add the channel URL." },
  goodfirms: { status: "in_progress", verification: "verification_required", notes: "May exist; not found in a public search on 2 Dec 2026." },
};
