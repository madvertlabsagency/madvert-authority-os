import { AuditRunner } from "@/components/intel/AuditRunner";
import { PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "SEO & AEO Audit" };

export default async function AuditPage() {
  const ctx = await getCtx();
  const b = await db.businessProfile.findUnique({ where: { workspaceId: ctx.workspace.id } });
  return (
    <>
      <PageHeader eyebrow="AI SEO Intelligence" title="SEO & AEO Audit" description="Checks a public page for the signals search engines and AI answer engines read: titles, structured data, crawl rules, FAQ content and more." />
      <AuditRunner initial={b?.website ?? ""} />
    </>
  );
}
