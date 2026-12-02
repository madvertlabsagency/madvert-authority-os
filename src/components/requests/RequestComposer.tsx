"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Mail, MessageCircle, Send, Smartphone } from "lucide-react";
import { listContactsForPicker, prepareRequest, sendPrepared } from "@/app/actions/requests";
import { CopyButton, Dialog, useToast } from "../client";

type Opt = { id: string; name: string; channel?: string };
type Contact = Awaited<ReturnType<typeof listContactsForPicker>>[number];

export function RequestComposer({ open, onClose, contact, templates, pages }: { open: boolean; onClose: () => void; contact?: { id: string; name: string; channel: string } | null; templates: (Opt & { channel: string })[]; pages: Opt[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [options, setOptions] = useState<Contact[]>([]);
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(contact ? { id: contact.id, name: contact.name } : null);
  const [channel, setChannel] = useState<"whatsapp" | "email" | "sms">((contact?.channel as "whatsapp") ?? "whatsapp");
  const [templateId, setTemplateId] = useState("");
  const [pageId, setPageId] = useState(pages[0]?.id ?? "");
  const [prep, setPrep] = useState<{ requestId: string; link: string; body: string; subject: string; to?: string | null; warning?: string; reused?: boolean; testMode?: boolean } | null>(null);

  useEffect(() => {
    if (!open || picked) return;
    const t = setTimeout(() => listContactsForPicker(q).then(setOptions), 200);
    return () => clearTimeout(t);
  }, [q, open, picked]);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    // Reset the composer each time it opens (adjusted during render rather than in an effect).
    setWasOpen(open);
    if (open) {
      setPrep(null);
      setPicked(contact ? { id: contact.id, name: contact.name } : null);
    }
  }

  const prepare = () =>
    start(async () => {
      if (!picked) return;
      const r = await prepareRequest({ contactId: picked.id, channel, templateId: templateId || undefined, pageId: pageId || undefined });
      if ("error" in r && r.error) toast("error", r.error);
      else if ("ok" in r) setPrep({ requestId: r.requestId!, link: r.link!, body: r.body!, subject: r.subject!, to: r.to, warning: r.warning, reused: r.reused, testMode: r.testMode });
    });

  const send = () =>
    start(async () => {
      if (!prep) return;
      const r = await sendPrepared({ requestId: prep.requestId, channel, body: prep.body, subject: prep.subject });
      if ("error" in r && r.error) return toast("error", r.error);
      if ("waUrl" in r && r.waUrl) window.open(r.waUrl, "_blank", "noopener");
      toast("ok", channel === "whatsapp" ? "WhatsApp opened with your message. Press send in WhatsApp." : r.status === "test" ? "Test Mode: logged, not delivered" : "Sent");
      router.refresh();
      onClose();
    });

  const channelTemplates = templates.filter((t) => t.channel === channel);

  return (
    <Dialog open={open} onClose={onClose} title="Request a review" wide>
      {!prep ? (
        <div className="space-y-4">
          <div>
            <span className="label">Customer</span>
            {picked ? (
              <div className="flex items-center justify-between rounded-lg border border-line-strong bg-bg-2 px-3 py-2">
                <span className="font-semibold">{picked.name}</span>
                {!contact ? (
                  <button className="text-[0.8rem] text-blue" onClick={() => setPicked(null)}>
                    Change
                  </button>
                ) : null}
              </div>
            ) : (
              <>
                <input className="input" placeholder="Search by name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customer" />
                <ul className="mt-2 max-h-52 overflow-y-auto rounded-lg border border-line">
                  {options.map((o) => (
                    <li key={o.id}>
                      <button
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-[0.85rem] hover:bg-elev disabled:opacity-50"
                        disabled={o.optedOut}
                        onClick={() => {
                          setPicked({ id: o.id, name: `${o.firstName} ${o.lastName ?? ""}`.trim() });
                          setChannel(o.preferredChannel as "whatsapp");
                        }}
                      >
                        <span>
                          {o.firstName} {o.lastName} {o.isDemo ? <span className="text-[0.7rem] text-[#a593ff]">demo</span> : null}
                        </span>
                        <span className="text-[0.72rem] text-faint">{o.optedOut ? "opted out" : o.email ?? o.whatsapp}</span>
                      </button>
                    </li>
                  ))}
                  {!options.length ? <li className="px-3 py-3 text-[0.82rem] text-muted">No customers found.</li> : null}
                </ul>
              </>
            )}
          </div>
          <div>
            <span className="label">Channel</span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["whatsapp", "WhatsApp", MessageCircle],
                  ["email", "Email", Mail],
                  ["sms", "SMS", Smartphone],
                ] as const
              ).map(([k, l, I]) => (
                <button key={k} type="button" onClick={() => setChannel(k)} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-[0.85rem] ${channel === k ? "border-blue bg-blue/10 text-fg" : "border-line-strong text-muted"}`}>
                  <I className="h-4 w-4" /> {l}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="label">Template</span>
              <select className="input" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                <option value="">Default {channel} request</option>
                {channelTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">Review page</span>
              <select className="input" value={pageId} onChange={(e) => setPageId(e.target.value)}>
                {pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex justify-end">
            <button className="btn-primary" disabled={!picked || pending} onClick={prepare}>
              {pending ? "Preparing…" : "Create personal link"}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {prep.warning ? <p className="rounded-lg border border-amber/30 bg-amber/10 px-3 py-2 text-[0.82rem] text-amber">{prep.warning}</p> : null}
          <div>
            <span className="label">Personal review link {prep.reused ? "(existing link reused)" : ""}</span>
            <div className="flex gap-2">
              <input readOnly className="input font-mono text-[0.8rem]" value={prep.link} aria-label="Review link" />
              <CopyButton text={prep.link} />
            </div>
          </div>
          {channel === "email" ? (
            <label className="block">
              <span className="label">Subject</span>
              <input className="input" value={prep.subject} onChange={(e) => setPrep({ ...prep, subject: e.target.value })} />
            </label>
          ) : null}
          <label className="block">
            <span className="label">Message to {prep.to ?? "customer"}</span>
            <textarea className="input min-h-[200px]" value={prep.body} onChange={(e) => setPrep({ ...prep, body: e.target.value })} />
          </label>
          {channel !== "whatsapp" && prep.testMode ? <p className="text-[0.78rem] text-amber">Test Mode is on: this {channel} is logged but not delivered.</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <CopyButton text={prep.body} label="Copy message" />
            <button className="btn-primary" onClick={send} disabled={pending}>
              {channel === "whatsapp" ? <MessageCircle className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              {channel === "whatsapp" ? "Open in WhatsApp" : `Send ${channel}`}
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
