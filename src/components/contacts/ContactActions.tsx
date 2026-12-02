"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pencil, Send, Trash2 } from "lucide-react";
import { addNote, eraseContact, scheduleFollowUp, setConsent, setOptOut } from "@/app/actions/contacts";
import type { Field } from "@/lib/resources";
import { Dialog, useConfirm, useToast } from "../client";
import { RequestComposer } from "../requests/RequestComposer";
import { RecordForm, type Row } from "../resource/RecordForm";

type Props = {
  contact: Row & { firstName: string; lastName: string | null; preferredChannel: string; optedOut: boolean; nextFollowUpAt: string | null };
  consents: Record<string, boolean | null>;
  fields: Field[];
  templates: { id: string; name: string; channel: string }[];
  pages: { id: string; name: string }[];
  canWrite: boolean;
  canManage: boolean;
};

export function ContactActions(p: Props) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, node } = useConfirm();
  const [pending, start] = useTransition();
  const [composer, setComposer] = useState(false);
  const [edit, setEdit] = useState(false);
  const [note, setNote] = useState("");
  const [follow, setFollow] = useState(p.contact.nextFollowUpAt?.slice(0, 10) ?? "");
  const run = (fn: () => Promise<{ ok?: boolean; error?: string }>, ok: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.error) toast("error", r.error);
      else {
        toast("ok", ok);
        after?.();
        router.refresh();
      }
    });

  if (!p.canWrite) return null;
  return (
    <div className="space-y-4">
      <div className="card space-y-2 p-4">
        <button className="btn-primary w-full" onClick={() => setComposer(true)} disabled={p.contact.optedOut}>
          <Send className="h-4 w-4" /> {p.contact.optedOut ? "Opted out" : "Request a review"}
        </button>
        <button className="btn-secondary w-full" onClick={() => setEdit(true)}>
          <Pencil className="h-4 w-4" /> Edit contact
        </button>
      </div>

      <div className="card p-4">
        <h3 className="h-display mb-3 text-[0.95rem]">Communication consent</h3>
        {(["whatsapp", "email", "sms"] as const).map((ch) => (
          <label key={ch} className="flex items-center justify-between py-1.5 text-[0.85rem]">
            <span className="capitalize">{ch}</span>
            <select className="input !w-auto !py-1 text-[0.8rem]" value={p.consents[ch] == null ? "" : p.consents[ch] ? "yes" : "no"} onChange={(e) => e.target.value && run(() => setConsent(String(p.contact.id), ch, e.target.value === "yes"), "Consent updated")} aria-label={`${ch} consent`}>
              <option value="">Not recorded</option>
              <option value="yes">Granted</option>
              <option value="no">Refused</option>
            </select>
          </label>
        ))}
        <button className={`mt-2 w-full ${p.contact.optedOut ? "btn-secondary" : "btn-danger"} btn-sm`} disabled={pending} onClick={() => run(() => setOptOut(String(p.contact.id), !p.contact.optedOut), p.contact.optedOut ? "Opted back in" : "Opted out")}>
          {p.contact.optedOut ? "Opt back in" : "Opt out of all messages"}
        </button>
      </div>

      <div className="card p-4">
        <h3 className="h-display mb-2 text-[0.95rem]">Next follow-up</h3>
        <div className="flex gap-2">
          <input type="date" className="input" value={follow} onChange={(e) => setFollow(e.target.value)} aria-label="Follow-up date" />
          <button className="btn-secondary btn-sm" onClick={() => run(() => scheduleFollowUp(String(p.contact.id), follow || null), follow ? "Follow-up scheduled" : "Follow-up cleared")}>
            Save
          </button>
        </div>
      </div>

      <div className="card p-4">
        <h3 className="h-display mb-2 text-[0.95rem]">Add note</h3>
        <textarea className="input min-h-[80px]" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
        <button className="btn-secondary btn-sm mt-2" disabled={!note.trim() || pending} onClick={() => run(() => addNote(String(p.contact.id), note), "Note added", () => setNote(""))}>
          Save note
        </button>
      </div>

      {p.canManage ? (
        <button
          className="btn-ghost btn-sm w-full text-red"
          onClick={async () => {
            if (await confirm(`Permanently erase ${p.contact.firstName} and their personal data? Use this for data deletion requests.`))
              run(() => eraseContact(String(p.contact.id)), "Contact erased", () => router.push("/contacts"));
          }}
        >
          <Trash2 className="h-4 w-4" /> Erase personal data
        </button>
      ) : null}

      <RequestComposer open={composer} onClose={() => setComposer(false)} contact={{ id: String(p.contact.id), name: `${p.contact.firstName} ${p.contact.lastName ?? ""}`.trim(), channel: p.contact.preferredChannel }} templates={p.templates} pages={p.pages} />
      <Dialog open={edit} onClose={() => setEdit(false)} title="Edit contact" wide>
        <RecordForm resource="contacts" fields={p.fields} record={p.contact} onDone={() => setEdit(false)} />
      </Dialog>
      {node}
    </div>
  );
}
