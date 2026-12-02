import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignControls } from "@/components/campaigns/CampaignControls";
import { Funnel } from "@/components/charts";
import { StatCard } from "@/components/StatCard";
import { DemoBadge, Notice, PageHeader, Section, StatusBadge } from "@/components/ui";
import { stageLabel } from "@/lib/defaults";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const c = await db.reviewCampaign.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { members: { include: { contact: true } }, requests: { include: { events: true } } } });
  if (!c) notFound();
  const tpl = c.templateId ? await db.communicationTemplate.findUnique({ where: { id: c.templateId } }) : null;
  const ev = (t: string) => c.requests.reduce((a, r) => a + r.events.filter((e) => e.type === t).length, 0);
  const reached = (stages: string[]) => c.requests.filter((r) => stages.includes(r.stage)).length;
  const sent = c.requests.filter((r) => r.sentAt).length;
  const msgs = await db.message.findMany({ where: { requestId: { in: c.requests.map((r) => r.id) } }, select: { status: true } });
  const funnel = [
    { step: "Sent", value: sent },
    { step: "Link opened", value: c.requests.filter((r) => r.openedAt).length },
    { step: "Portal visit", value: reached(["visited", "feedback", "platform_opened", "awaiting_verification", "verified", "testimonial", "completed"]) },
    { step: "Feedback", value: reached(["feedback", "platform_opened", "awaiting_verification", "verified", "testimonial", "completed"]) },
    { step: "Platform clicks", value: ev("platform_click") },
    { step: "Verified reviews", value: reached(["verified", "completed"]) },
  ];
  const reqByContact = new Map(c.requests.map((r) => [r.contactId, r]));
  return (
    <>
      <PageHeader eyebrow="Review Campaign" title={c.name} description={<span className="flex flex-wrap items-center gap-2"><StatusBadge value={c.status} />{c.isDemo ? <DemoBadge /> : null}<span>{c.channel} · {c.objective}</span></span>} actions={<CampaignControls id={c.id} status={c.status} canApprove={can(ctx.role, "campaigns.approve")} testMode={ctx.workspace.testMode} />} />
      {c.status === "draft" ? <div className="mb-4"><Notice tone="amber">Draft. Nothing has been sent. {can(ctx.role, "campaigns.approve") ? "Preview the message, then approve and launch." : "A manager needs to approve it."}</Notice></div> : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Customers" value={c.members.length} />
        <StatCard label="Sent / prepared" value={sent} />
        <StatCard label="Delivered or opened" value={msgs.filter((m) => ["delivered", "opened", "clicked"].includes(m.status)).length} hint="email only" />
        <StatCard label="Opt-outs" value={reached(["opted_out"])} />
        <StatCard label="Testimonials" value={ev("testimonial")} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Section title="Customers">
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Customer</th><th>Member status</th><th>Request stage</th><th>Follow-ups</th><th>Next reminder</th></tr></thead>
              <tbody>
                {c.members.map((m) => {
                  const r = reqByContact.get(m.contactId);
                  return (
                    <tr key={m.id}>
                      <td><Link href={`/contacts/${m.contactId}`} className="font-semibold hover:text-blue">{m.contact.firstName} {m.contact.lastName}</Link></td>
                      <td><StatusBadge value={m.status === "added" ? "pending" : m.status} /></td>
                      <td>{r ? <StatusBadge value={r.stage} label={stageLabel(r.stage)} /> : <span className="text-faint">Not sent</span>}</td>
                      <td className="num">{r?.followUpCount ?? 0}</td>
                      <td className="text-muted">{r?.nextFollowUpAt?.toLocaleDateString("en-GB") ?? "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
        <div className="space-y-5">
          <Section title="Performance"><Funnel data={funnel} /></Section>
          <Section title="Settings">
            <dl className="space-y-2 text-[0.84rem]">
              <div className="flex justify-between"><dt className="text-muted">Template</dt><dd>{tpl?.name ?? "-"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Send</dt><dd>{c.sendAt?.toLocaleString("en-GB") ?? "On approval"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Reminders</dt><dd>{((c.followUps as number[]) ?? []).slice(0, c.maxFollowUps).map((d) => `day ${d}`).join(", ") || "None"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Approved</dt><dd>{c.approvedBy ? `${c.approvedBy}, ${c.approvedAt?.toLocaleDateString("en-GB")}` : "Not yet"}</dd></div>
            </dl>
          </Section>
        </div>
      </div>
    </>
  );
}
