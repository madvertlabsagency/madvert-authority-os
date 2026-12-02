import Link from "next/link";
import { Mail, MessageCircle, Smartphone } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { DemoBadge, LinkOut, Notice, PageHeader, Section, StatusBadge } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { waLink } from "@/lib/server/messaging";

const INFO = {
  whatsapp: { title: "WhatsApp", icon: <MessageCircle className="h-4 w-4" />, provider: "whatsapp_cloud", note: "Messages are sent by your team through click-to-chat: Authority OS writes the personal message and opens WhatsApp; you press send. Automated sending needs the official WhatsApp Business Cloud API with Meta-approved templates. Unofficial automation is not used because it can get your number banned." },
  email: { title: "Email", icon: <Mail className="h-4 w-4" />, provider: "resend", note: "Email is delivered through Resend (or SMTP) once connected and Test Mode is off. Every email includes your reply-to address; customers can opt out from their review page." },
  sms: { title: "SMS", icon: <Smartphone className="h-4 w-4" />, provider: "twilio", note: "SMS goes through Twilio once connected and Test Mode is off. Messages include “Reply STOP to opt out”." },
} as const;

export async function ChannelPage({ channel }: { channel: keyof typeof INFO }) {
  const ctx = await getCtx();
  const W = { workspaceId: ctx.workspace.id, channel, ...ctx.demo };
  const info = INFO[channel];
  const [msgs, total, byStatus, templates, integ, optOuts] = await Promise.all([
    db.message.findMany({ where: W, include: { contact: true }, orderBy: { createdAt: "desc" }, take: 60 }),
    db.message.count({ where: W }),
    db.message.groupBy({ by: ["status"], where: W, _count: true }),
    db.communicationTemplate.findMany({ where: { workspaceId: ctx.workspace.id, channel, ...ctx.demo } }),
    db.integrationConfig.findUnique({ where: { workspaceId_provider: { workspaceId: ctx.workspace.id, provider: info.provider } } }),
    db.communicationConsent.count({ where: { channel, granted: false, contact: { workspaceId: ctx.workspace.id } } }),
  ]);
  const st = (s: string[]) => byStatus.filter((b) => s.includes(b.status)).reduce((a, b) => a + b._count, 0);
  return (
    <>
      <PageHeader eyebrow="Communication" title={info.title} description={`${info.title} review requests, reminders and thank-you messages.`} actions={<><Link href="/templates" className="btn-secondary">Templates</Link><Link href="/requests?new=1" className="btn-primary">{info.icon} New message</Link></>} />
      <div className="mb-5"><Notice tone={integ?.status === "connected" ? "blue" : "amber"}>{info.note} Integration: <strong>{integ?.status?.replace(/_/g, " ") ?? "not connected"}</strong>. <Link href="/integrations" className="text-blue underline">Integrations</Link>{ctx.workspace.testMode ? " · Test Mode is on: nothing is delivered." : ""}</Notice></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Messages" value={total} />
        <StatCard label={channel === "whatsapp" ? "Prepared (manual)" : "Sent"} value={st(channel === "whatsapp" ? ["manual"] : ["sent", "delivered", "opened", "clicked"])} />
        <StatCard label={channel === "email" ? "Opened or clicked" : "Test mode"} value={st(channel === "email" ? ["opened", "clicked"] : ["test"])} />
        <StatCard label="Failed / opted out" value={st(["failed", "bounced"]) + optOuts} />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Section title="Recent messages">
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Customer</th><th>Message</th><th>Status</th><th>Date</th>{channel === "whatsapp" ? <th /> : null}</tr></thead>
              <tbody>
                {msgs.map((m) => (
                  <tr key={m.id}>
                    <td>{m.contact ? <Link href={`/contacts/${m.contact.id}`} className="font-semibold hover:text-blue">{m.contact.firstName} {m.contact.lastName}</Link> : "-"} {m.isDemo ? <DemoBadge /> : null}</td>
                    <td className="max-w-[380px]"><span className="line-clamp-2 text-muted">{m.subject ? `${m.subject}: ` : ""}{m.body}</span></td>
                    <td><StatusBadge value={m.status === "manual" ? "sent" : m.status} label={m.status === "manual" ? "Manual" : undefined} /></td>
                    <td className="whitespace-nowrap text-muted">{m.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</td>
                    {channel === "whatsapp" ? <td>{m.contact && (m.contact.whatsapp || m.contact.phone) ? <LinkOut href={waLink(m.contact.whatsapp || m.contact.phone, "")}>Open chat</LinkOut> : null}</td> : null}
                  </tr>
                ))}
                {!msgs.length ? <tr><td colSpan={5} className="py-10 text-center text-muted">No {info.title} messages yet.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </Section>
        <Section title="Templates" actions={<Link href="/templates" className="text-[0.78rem] text-blue">Manage</Link>}>
          <ul className="space-y-2 text-[0.84rem]">
            {templates.map((t) => (
              <li key={t.id} className="rounded-lg bg-elev/50 p-2.5"><div className="flex justify-between"><span className="font-semibold">{t.name}</span>{channel === "whatsapp" ? <StatusBadge value={t.approval} /> : null}</div><p className="mt-1 line-clamp-2 text-[0.76rem] text-muted">{t.body}</p></li>
            ))}
          </ul>
        </Section>
      </div>
    </>
  );
}
