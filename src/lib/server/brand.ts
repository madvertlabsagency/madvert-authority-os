import "server-only";
import { db } from "./db";

/** Organization / LocalBusiness JSON-LD. No ratings or review markup: those must come from real, first-party data only. */
export async function organizationSchema(workspaceId: string) {
  const b = await db.businessProfile.findUnique({ where: { workspaceId } });
  if (!b) return "{}";
  const sameAs = ((b.socialProfiles as { url: string; verified?: boolean }[]) ?? []).filter((s) => s.verified && s.url).map((s) => s.url);
  const json = {
    "@context": "https://schema.org",
    "@type": b.address ? ["Organization", "LocalBusiness"] : "Organization",
    name: b.companyName,
    legalName: b.legalName || undefined,
    url: b.website || undefined,
    logo: b.logoUrl || undefined,
    description: b.shortDescription || undefined,
    slogan: b.tagline || undefined,
    email: b.email || undefined,
    telephone: b.phone || undefined,
    foundingDate: b.foundingYear ? String(b.foundingYear) : undefined,
    founder: b.founderName ? { "@type": "Person", name: b.founderName, jobTitle: b.founderTitle || undefined } : undefined,
    address: b.address ? { "@type": "PostalAddress", streetAddress: b.address, addressLocality: b.city || undefined, postalCode: b.postalCode || undefined, addressCountry: b.country || undefined } : undefined,
    areaServed: b.markets.length ? b.markets : undefined,
    knowsAbout: b.services.length ? b.services : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  };
  return JSON.stringify(json, null, 2);
}

const norm = (s?: string | null) => (s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
export const phoneNorm = (s?: string | null) => (s ?? "").replace(/\D/g, "").replace(/^0/, "92");
export { norm };
