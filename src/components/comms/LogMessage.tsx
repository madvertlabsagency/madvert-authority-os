"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { logMessage } from "@/app/actions/comms";
import { useToast } from "../client";

export function LogMessage({ contactId, channel }: { contactId: string; channel: "whatsapp" | "email" | "sms" }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [body, setBody] = useState("");
  const [dir, setDir] = useState<"inbound" | "outbound">("inbound");
  return (
    <div className="border-t border-line p-3">
      <textarea className="input min-h-[70px]" placeholder="Paste or note a message that happened outside Authority OS" value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message" />
      <div className="mt-2 flex justify-end gap-2">
        <select className="input !w-auto !py-1.5 text-[0.8rem]" value={dir} onChange={(e) => setDir(e.target.value as "inbound")} aria-label="Direction"><option value="inbound">Customer replied</option><option value="outbound">We sent</option></select>
        <button className="btn-primary btn-sm" disabled={!body.trim() || pending} onClick={() => start(async () => { const r = await logMessage({ contactId, channel, body, direction: dir }); if (r.error) toast("error", r.error); else { setBody(""); router.refresh(); } })}>Log message</button>
      </div>
    </div>
  );
}
