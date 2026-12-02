import Link from "next/link";
import { LogMessage } from "@/components/comms/LogMessage";
import { DemoBadge, Empty, PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Conversations" };

export default async function ConversationsPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const ctx = await getCtx();
  const sp = await searchParams;
  const convs = await db.conversation.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, orderBy: { lastMessageAt: "desc" }, take: 100, include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } } });
  const contacts = await db.contact.findMany({ where: { id: { in: convs.map((c) => c.contactId) } }, select: { id: true, firstName: true, lastName: true } });
  const name = new Map(contacts.map((c) => [c.id, `${c.firstName} ${c.lastName ?? ""}`.trim()]));
  const sel = convs.find((c) => c.id === sp.id) ?? convs[0];
  const thread = sel ? await db.message.findMany({ where: { conversationId: sel.id }, orderBy: { createdAt: "asc" } }) : [];
  return (
    <>
      <PageHeader eyebrow="Communication" title="Conversations" description="Every thread with every customer, across WhatsApp, email and SMS." />
      {!convs.length ? <Empty title="No conversations yet" description="Send a review request to start one." /> : (
        <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <ul className="card max-h-[75vh] divide-y divide-line overflow-y-auto">
            {convs.map((c) => (
              <li key={c.id}>
                <Link href={`/conversations?id=${c.id}`} className={`block px-4 py-3 ${c.id === sel?.id ? "bg-elev" : "hover:bg-elev/50"}`}>
                  <div className="flex justify-between gap-2"><span className="truncate text-[0.86rem] font-semibold">{name.get(c.contactId)}</span><span className="text-[0.7rem] text-faint uppercase">{c.channel}</span></div>
                  <p className="truncate text-[0.78rem] text-muted">{c.messages[0]?.body}</p>
                  {c.isDemo ? <DemoBadge /> : null}
                </Link>
              </li>
            ))}
          </ul>
          {sel ? (
            <div className="card flex flex-col">
              <div className="flex items-center justify-between border-b border-line px-4 py-3"><Link href={`/contacts/${sel.contactId}`} className="h-display hover:text-blue">{name.get(sel.contactId)}</Link><span className="text-[0.75rem] text-muted uppercase">{sel.channel}</span></div>
              <ol className="flex max-h-[55vh] flex-1 flex-col gap-3 overflow-y-auto p-4">
                {thread.map((m) => (
                  <li key={m.id} className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-[0.86rem] whitespace-pre-line ${m.direction === "inbound" ? "self-start bg-elev" : "self-end bg-blue/15"}`}>
                    {m.subject ? <p className="mb-1 font-semibold">{m.subject}</p> : null}
                    {m.body}
                    <p className="mt-1 text-[0.68rem] text-faint">{m.createdAt.toLocaleString("en-GB")} · {m.status}</p>
                  </li>
                ))}
              </ol>
              <LogMessage contactId={sel.contactId} channel={sel.channel as "whatsapp"} />
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}
