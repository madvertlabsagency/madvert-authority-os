"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { moveRequest } from "@/app/actions/requests";
import { PIPELINE_STAGES } from "@/lib/defaults";
import { useToast } from "../client";
import { RequestComposer } from "./RequestComposer";

export type Card = { id: string; contactId: string; name: string; channel: string; stage: string; sentAt: string | null; followUps: number; isDemo: boolean; campaign: string | null };

export function Pipeline({ cards, templates, pages, canWrite }: { cards: Card[]; templates: { id: string; name: string; channel: string }[]; pages: { id: string; name: string }[]; canWrite: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [local, setLocal] = useState<Record<string, string>>({});
  const [composer, setComposer] = useState(sp.get("new") === "1");

  const stageOf = (c: Card) => local[c.id] ?? c.stage;
  const move = (id: string, stage: string) => {
    const prev = local[id];
    setLocal((s) => ({ ...s, [id]: stage }));
    start(async () => {
      const r = await moveRequest(id, stage);
      if (r.error) {
        toast("error", r.error);
        setLocal((s) => ({ ...s, [id]: prev ?? cards.find((c) => c.id === id)!.stage }));
      } else router.refresh();
    });
  };

  return (
    <>
      <div className="mb-3 flex justify-end">
        {canWrite ? (
          <button className="btn-primary" onClick={() => setComposer(true)}>
            <Plus className="h-4 w-4" /> New review request
          </button>
        ) : null}
      </div>
      <div className={`flex gap-3 overflow-x-auto pb-4 ${pending ? "opacity-80" : ""}`}>
        {PIPELINE_STAGES.map((s) => {
          const items = cards.filter((c) => stageOf(c) === s.key);
          return (
            <section
              key={s.key}
              aria-label={s.label}
              className={`flex w-[250px] shrink-0 flex-col rounded-2xl border bg-card/60 transition ${over === s.key ? "border-blue" : "border-line"}`}
              onDragOver={(e) => {
                if (!canWrite) return;
                e.preventDefault();
                setOver(s.key);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={() => {
                if (drag && canWrite) move(drag, s.key);
                setDrag(null);
                setOver(null);
              }}
            >
              <header className="flex items-center justify-between border-b border-line px-3 py-2.5">
                <h3 className="text-[0.76rem] font-semibold">{s.label}</h3>
                <span className="num rounded-full bg-elev px-2 text-[0.72rem] text-muted">{items.length}</span>
              </header>
              <ul className="flex max-h-[62vh] flex-col gap-2 overflow-y-auto p-2">
                {items.map((c) => (
                  <li
                    key={c.id}
                    draggable={canWrite}
                    onDragStart={() => setDrag(c.id)}
                    className="cursor-grab rounded-xl border border-line bg-elev/70 p-2.5 text-[0.8rem] shadow-sm active:cursor-grabbing"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <Link href={`/contacts/${c.contactId}`} className="truncate font-semibold hover:text-blue">
                        {c.name}
                      </Link>
                      {c.isDemo ? <span className="text-[0.65rem] text-[#a593ff]">demo</span> : null}
                    </div>
                    <p className="mt-0.5 text-[0.72rem] text-faint">
                      {c.channel}
                      {c.sentAt ? ` · sent ${new Date(c.sentAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
                      {c.followUps ? ` · ${c.followUps} follow-up(s)` : ""}
                    </p>
                    {c.campaign ? <p className="truncate text-[0.7rem] text-muted">{c.campaign}</p> : null}
                    {canWrite ? (
                      <select aria-label={`Move ${c.name}`} className="mt-2 w-full rounded-md border border-line bg-bg-2 px-1.5 py-1 text-[0.72rem]" value={stageOf(c)} onChange={(e) => move(c.id, e.target.value)}>
                        {PIPELINE_STAGES.map((x) => (
                          <option key={x.key} value={x.key}>
                            {x.label}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <RequestComposer open={composer} onClose={() => setComposer(false)} templates={templates} pages={pages} />
    </>
  );
}
