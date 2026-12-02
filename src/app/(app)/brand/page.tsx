import { BrandForm } from "@/components/brand/BrandForm";
import { PageHeader } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { organizationSchema } from "@/lib/server/brand";
import { db } from "@/lib/server/db";

export const metadata = { title: "Brand Profile Manager" };

export default async function BrandPage() {
  const ctx = await getCtx();
  const b = await db.businessProfile.upsert({ where: { workspaceId: ctx.workspace.id }, create: { workspaceId: ctx.workspace.id, companyName: ctx.workspace.name }, update: {} });
  const lines = (a: string[]) => a.join("\n");
  const initial: Record<string, string> = {
    companyName: b.companyName, legalName: b.legalName ?? "", tagline: b.tagline ?? "", shortDescription: b.shortDescription ?? "", description: b.description ?? "", website: b.website ?? "", email: b.email ?? "", phone: b.phone ?? "", hours: b.hours ?? "", address: b.address ?? "", city: b.city ?? "", postalCode: b.postalCode ?? "", country: b.country ?? "", foundingYear: b.foundingYear ? String(b.foundingYear) : "", founderName: b.founderName ?? "", founderTitle: b.founderTitle ?? "", logoUrl: b.logoUrl ?? "", brandColors: b.brandColors.join(", "),
    services: lines(b.services), serviceCategories: lines(b.serviceCategories), industries: lines(b.industries), markets: lines(b.markets), certifications: lines(b.certifications), awards: lines(b.awards),
    socialProfiles: ((b.socialProfiles as { platform: string; url: string; verified?: boolean }[]) ?? []).map((s) => `${s.platform} | ${s.url}${s.verified ? " | verified" : ""}`).join("\n"),
    descriptions: JSON.stringify(b.descriptions ?? []),
  };
  return (
    <>
      <PageHeader eyebrow="Brand Authority" title="Brand Profile Manager" description="The single source of truth for your business details. Copy any field into a directory, or export structured data." />
      <BrandForm initial={initial} schema={await organizationSchema(ctx.workspace.id)} canWrite={can(ctx.role, "records.write")} />
    </>
  );
}
