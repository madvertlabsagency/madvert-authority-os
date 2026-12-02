import Link from "next/link";
import { DemoBadge, PageHeader, StatusBadge } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Communication History" };

export default async function CommunicationsPage({ searchParams }: { searchParams: Promise<{ channel?: string; status?: string; page?: string }> }) {
  const ctx = await getCtx();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const where = { workspaceId: ctx.workspace.id, ...ctx.demo, ...(sp.channel ? { channel: sp.channel } : {}), ...(sp.status ? { status: sp.status } : {}) };
  const [rows, total] = await Promise.all([db.message.findMany({ where, include: { contact: true }, orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50 }), db.message.count({ where })]);
  return (
    <>
      <PageHeader eyebrow="Customer Management" title="Communication History" description="Every message logged or sent, with delivery status." />
      <form className="card mb-4 flex flex-wrap gap-2 p-3">
        <select name="channel" defaultValue={sp.channel ?? ""} className="input !w-auto" aria-label="Channel"><option value="">All channels</option><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="sms">SMS</option></select>
        <select name="status" defaultValue={sp.status ?? ""} className="input !w-auto" aria-label="Status"><option value="">All statuses</option>{["manual", "test", "sent", "delivered", "opened", "clicked", "bounced", "failed"].map((s) => <option key={s} value={s}>{s}</option>)}</select>
        <button className="btn-secondary">Filter</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Date</th><th>Customer</th><th>Channel</th><th>Direction</th><th>Message</th><th>Status</th><th>Provider</th></tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap text-muted">{m.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td>{m.contact ? <Link href={`/contacts/${m.contact.id}`} className="hover:text-blue">{m.contact.firstName} {m.contact.lastName}</Link> : "-"} {m.isDemo ? <DemoBadge /> : null}</td>
                <td>{m.channel}</td><td>{m.direction}</td>
                <td className="max-w-[360px]"><span className="line-clamp-2 text-muted">{m.body}</span>{m.error ? <span className="block text-[0.75rem] text-red">{m.error}</span> : null}</td>
                <td><StatusBadge value={m.status === "manual" ? "sent" : m.status === "failed" ? "error" : m.status} label={m.status} /></td>
                <td className="text-muted">{m.provider}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex justify-between text-[0.82rem] text-muted"><span>{total} messages</span><span className="flex gap-2">{page > 1 ? <Link className="btn-ghost btn-sm" href={`?${new URLSearchParams({ ...sp, page: String(page - 1) } as Record<string, string>)}`}>Previous</Link> : null}{page * 50 < total ? <Link className="btn-ghost btn-sm" href={`?${new URLSearchParams({ ...sp, page: String(page + 1) } as Record<string, string>)}`}>Next</Link> : null}</span></div>
    </>
  );
}
