import Link from "next/link";
import { notFound } from "next/navigation";
import { TestimonialActions } from "@/components/TestimonialActions";
import { Badge, DemoBadge, Notice, PageHeader, Section, StatusBadge } from "@/components/ui";
import { CONSENT_SCOPES } from "@/lib/defaults";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function TestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const t = await db.testimonial.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { files: true, consents: true, contact: true } });
  if (!t) notFound();
  const answers = Object.entries((t.answers as Record<string, string>) ?? {}).filter(([, v]) => v);
  return (
    <>
      <PageHeader eyebrow="Testimonial" title={t.name} description={<span className="flex flex-wrap gap-2"><StatusBadge value={t.status} /><Badge tone="blue">{t.type}</Badge>{t.featured ? <Badge tone="violet">Featured</Badge> : null}{t.isDemo ? <DemoBadge /> : null}</span>} actions={<Link href="/testimonials" className="btn-secondary">All testimonials</Link>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          {t.files.map((f) => (
            <Section key={f.id} title={f.kind === "video" ? "Video" : f.kind === "audio" ? "Audio" : "File"}>
              {f.kind === "video" ? <video src={`/api/files/${f.storageKey}`} controls playsInline className="w-full rounded-xl bg-black" /> : f.kind === "audio" ? <audio src={`/api/files/${f.storageKey}`} controls className="w-full" /> : <a className="text-blue" href={`/api/files/${f.storageKey}`}>Download</a>}
              <p className="mt-2 text-[0.75rem] text-faint">{f.mime} · {(f.size / 1024 / 1024).toFixed(1)} MB</p>
            </Section>
          ))}
          <Section title="In their words">
            {t.body ? <blockquote className="border-l-2 border-blue pl-4 text-[1rem] leading-relaxed whitespace-pre-line">{t.body}</blockquote> : <p className="text-muted">No written text.</p>}
            {answers.length ? (
              <dl className="mt-4 space-y-3 border-t border-line pt-4 text-[0.86rem]">
                {answers.map(([q, a]) => (
                  <div key={q}><dt className="text-muted">{q}</dt><dd>{a}</dd></div>
                ))}
              </dl>
            ) : null}
            <p className="mt-4 text-[0.75rem] text-faint">Publish exactly as given. Fix spelling only; never change the meaning.</p>
          </Section>
        </div>
        <div className="space-y-4">
          <Section title="Publication permissions">
            <ul className="space-y-1.5 text-[0.85rem]">
              {CONSENT_SCOPES.map((c) => {
                const g = t.consents.find((x) => x.scope === c.key)?.granted;
                return <li key={c.key} className="flex justify-between"><span>{c.label}</span>{g ? <Badge tone="green">Allowed</Badge> : <Badge>Not allowed</Badge>}</li>;
              })}
            </ul>
            {t.consents.some((c) => c.scope === "internal_only" && c.granted) ? <div className="mt-3"><Notice tone="amber">Internal use only. Do not publish.</Notice></div> : null}
          </Section>
          <Section title="Details">
            <dl className="space-y-2 text-[0.85rem]">
              <div><dt className="text-[0.7rem] text-faint uppercase">Title</dt><dd>{t.designation ?? "-"}</dd></div>
              <div><dt className="text-[0.7rem] text-faint uppercase">Company</dt><dd>{t.companyName ?? "-"}</dd></div>
              <div><dt className="text-[0.7rem] text-faint uppercase">Customer</dt><dd>{t.contact ? <Link className="text-blue" href={`/contacts/${t.contact.id}`}>{t.contact.firstName} {t.contact.lastName}</Link> : "-"}</dd></div>
              <div><dt className="text-[0.7rem] text-faint uppercase">Received</dt><dd>{t.createdAt.toLocaleString("en-GB")}</dd></div>
            </dl>
          </Section>
          {can(ctx.role, "records.write") ? <TestimonialActions id={t.id} status={t.status} featured={t.featured} /> : null}
        </div>
      </div>
    </>
  );
}
