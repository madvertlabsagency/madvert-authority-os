import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle, Mail, MessageCircle, MessageSquare, Quote, Send, Star, StickyNote } from "lucide-react";
import { ContactActions } from "@/components/contacts/ContactActions";
import { PlatformBadge } from "@/components/PlatformBadge";
import { plain } from "@/components/resource/ResourcePage";
import type { Row } from "@/components/resource/RecordForm";
import { Badge, DemoBadge, PageHeader, Section, Stars, StatusBadge } from "@/components/ui";
import { stageLabel } from "@/lib/defaults";
import { platformLabel } from "@/lib/platforms";
import { RESOURCES } from "@/lib/resources";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function ContactPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const c = await db.contact.findFirst({
    where: { id, workspaceId: ctx.workspace.id, deletedAt: null },
    include: {
      company: true,
      notes: { orderBy: { createdAt: "desc" } },
      consents: { orderBy: { createdAt: "desc" } },
      requests: { include: { events: { orderBy: { createdAt: "desc" } }, campaign: true }, orderBy: { createdAt: "desc" } },
      reviews: { where: { deletedAt: null } },
      feedback: true,
      testimonials: true,
      messages: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
  if (!c) notFound();
  const [templates, pages, page] = await Promise.all([
    db.communicationTemplate.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, select: { id: true, name: true, channel: true } }),
    db.reviewPage.findMany({ where: { workspaceId: ctx.workspace.id, published: true }, select: { id: true, name: true } }),
    db.reviewPage.findFirst({ where: { workspaceId: ctx.workspace.id }, include: { platforms: { where: { enabled: true } } } }),
  ]);
  const consent = (ch: string) => c.consents.find((x) => x.channel === ch)?.granted ?? null;
  const reviewed = new Set(c.reviews.map((r) => r.platform));
  const clicked = new Set(c.requests.flatMap((r) => r.events.filter((e) => e.type === "platform_click").map((e) => String((e.data as { platform?: string }).platform))));

  type Item = { at: Date; icon: React.ReactNode; title: string; body?: string | null; tone?: string };
  const timeline: Item[] = [
    ...c.messages.map((m) => ({ at: m.createdAt, icon: m.channel === "email" ? <Mail className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />, title: `${m.channel} message · ${m.status}`, body: m.body })),
    ...c.requests.flatMap((r) => r.events.map((e) => ({ at: e.createdAt, icon: <Send className="h-3.5 w-3.5" />, title: `Review request: ${e.type.replace(/_/g, " ")}${(e.data as { platform?: string }).platform ? ` (${platformLabel(String((e.data as { platform?: string }).platform))})` : ""}` }))),
    ...c.feedback.map((f) => ({ at: f.createdAt, icon: <MessageSquare className="h-3.5 w-3.5" />, title: `Feedback${f.rating ? ` · ${f.rating}★` : ""}`, body: f.body })),
    ...c.reviews.map((r) => ({ at: r.publishedAt ?? r.createdAt, icon: <Star className="h-3.5 w-3.5" />, title: `Review on ${platformLabel(r.platform)} · ${r.verification}`, body: r.content })),
    ...c.testimonials.map((t) => ({ at: t.createdAt, icon: <Quote className="h-3.5 w-3.5" />, title: `${t.type} testimonial · ${t.status}`, body: t.body })),
    ...c.notes.map((n) => ({ at: n.createdAt, icon: <StickyNote className="h-3.5 w-3.5" />, title: `Note by ${n.author}`, body: n.body })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <>
      <PageHeader
        eyebrow={c.company?.name ?? "Contact"}
        title={`${c.firstName} ${c.lastName ?? ""}`.trim()}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge value={c.reviewStatus} label={stageLabel(c.reviewStatus)} />
            <StatusBadge value={c.status} />
            {c.optedOut ? <Badge tone="red">Opted out</Badge> : null}
            {c.isDemo ? <DemoBadge /> : null}
            {c.tags.map((t) => (
              <Badge key={t}>{t}</Badge>
            ))}
          </span>
        }
        actions={<Link href="/contacts" className="btn-secondary">All contacts</Link>}
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Section title="Profile">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[0.84rem] md:grid-cols-4">
              {[
                ["Email", c.email],
                ["Phone", c.phone],
                ["WhatsApp", c.whatsapp],
                ["Preferred", c.preferredChannel],
                ["Country", c.country],
                ["Time zone", c.timezone],
                ["Website", c.website],
                ["Account manager", c.accountManager],
                ["Project", c.projectName],
                ["Completed", c.projectCompletedAt?.toLocaleDateString("en-GB")],
                ["Services", c.services.join(", ")],
                ["Last contacted", c.lastContactedAt?.toLocaleDateString("en-GB")],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[0.7rem] text-faint uppercase">{k}</dt>
                  <dd className="break-words">{v || <span className="text-faint">-</span>}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section title="Review destinations" description="Where this customer has reviewed, and where they could still help">
            <div className="flex flex-wrap gap-2">
              {(page?.platforms ?? []).map((pl) => (
                <span key={pl.id} className={`chip px-3 py-1 ${reviewed.has(pl.platform) ? "border-emerald/40 bg-emerald/10 text-emerald" : clicked.has(pl.platform) ? "border-amber/40 bg-amber/10 text-amber" : "border-line-strong bg-elev text-muted"}`}>
                  {reviewed.has(pl.platform) ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
                  {platformLabel(pl.platform)} {reviewed.has(pl.platform) ? "reviewed" : clicked.has(pl.platform) ? "opened, unverified" : "pending"}
                </span>
              ))}
            </div>
          </Section>

          <div className="grid gap-5 lg:grid-cols-2">
            <Section title={`Review requests (${c.requests.length})`}>
              <ul className="space-y-2 text-[0.84rem]">
                {c.requests.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 rounded-lg bg-elev/50 px-3 py-2">
                    <span>
                      {r.campaign?.name ?? "Direct request"} · {r.channel}
                      <span className="block text-[0.72rem] text-faint">{r.sentAt ? `Sent ${r.sentAt.toLocaleDateString("en-GB")}` : "Not sent yet"} · link …{r.tokenHint}</span>
                    </span>
                    <StatusBadge value={r.stage} label={stageLabel(r.stage)} />
                  </li>
                ))}
                {!c.requests.length ? <li className="text-muted">No requests yet.</li> : null}
              </ul>
            </Section>
            <Section title={`Reviews & testimonials (${c.reviews.length + c.testimonials.length})`}>
              <ul className="space-y-2 text-[0.84rem]">
                {c.reviews.map((r) => (
                  <li key={r.id}>
                    <Link href={`/reviews/${r.id}`} className="flex items-center gap-2 hover:text-blue">
                      <PlatformBadge platform={r.platform} />
                      <Stars value={r.rating ? Number(r.rating) : null} size={11} />
                      <StatusBadge value={r.verification} />
                    </Link>
                  </li>
                ))}
                {c.testimonials.map((t) => (
                  <li key={t.id}>
                    <Link href={`/testimonials/${t.id}`} className="hover:text-blue">
                      {t.type} testimonial · <StatusBadge value={t.status} />
                    </Link>
                  </li>
                ))}
                {!c.reviews.length && !c.testimonials.length ? <li className="text-muted">None yet.</li> : null}
              </ul>
            </Section>
          </div>

          <Section title="Customer timeline">
            <ol className="relative space-y-4 border-l border-line pl-5">
              {timeline.map((t, i) => (
                <li key={i} className="relative">
                  <span className="absolute top-0.5 -left-[29px] grid h-6 w-6 place-items-center rounded-full border border-line bg-elev text-blue">{t.icon}</span>
                  <p className="text-[0.84rem] font-semibold capitalize">{t.title}</p>
                  <p className="text-[0.72rem] text-faint">{t.at.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                  {t.body ? <p className="mt-1 line-clamp-3 text-[0.82rem] whitespace-pre-line text-muted">{t.body}</p> : null}
                </li>
              ))}
              {!timeline.length ? <li className="text-[0.85rem] text-muted">No activity yet.</li> : null}
            </ol>
          </Section>
        </div>
        <ContactActions
          contact={plain(c) as unknown as Row & { firstName: string; lastName: string | null; preferredChannel: string; optedOut: boolean; nextFollowUpAt: string | null }}
          consents={{ whatsapp: consent("whatsapp"), email: consent("email"), sms: consent("sms") }}
          fields={RESOURCES.contacts.fields}
          templates={templates}
          pages={pages}
          canWrite={can(ctx.role, "records.write")}
          canManage={can(ctx.role, "workspace.manage")}
        />
      </div>
    </>
  );
}
