"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { archiveWorkspace, createWorkspace, switchWorkspace } from "@/app/actions/workspace";
import { useConfirm, useToast } from "../client";

export function WorkspaceManager({ list, current, canCreate }: { list: { id: string; name: string; slug: string; members: number; archived: boolean; canManage: boolean }[]; current: string; canCreate: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, node } = useConfirm();
  const [pending, start] = useTransition();
  const [v, setV] = useState({ name: "", slug: "" });
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((w) => (
          <div key={w.id} className={`${w.id === current ? "grad-border" : "card"} p-5`}>
            <p className="font-semibold">{w.name}</p>
            <p className="text-[0.78rem] text-muted">/{w.slug} · {w.members} member(s){w.archived ? " · Archived" : ""}</p>
            <div className="mt-4 flex gap-2">
              {w.id === current ? <span className="chip">Current</span> : !w.archived ? <button className="btn-secondary btn-sm" disabled={pending} onClick={() => start(async () => { await switchWorkspace(w.id); router.push("/"); router.refresh(); })}>Switch</button> : null}
              {w.canManage && w.id !== current && !w.archived ? <button className="btn-ghost btn-sm text-red" onClick={async () => { if (await confirm(`Archive ${w.name}? Data is kept; members lose access until restored by a super admin.`)) start(async () => { const r = await archiveWorkspace(w.id); if (r.error) toast("error", r.error); else router.refresh(); }); }}>Archive</button> : null}
            </div>
          </div>
        ))}
      </div>
      {canCreate ? (
        <div className="card grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block"><span className="label">New workspace (e.g. a client brand)</span><input className="input" value={v.name} onChange={(e) => setV({ name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })} /></label>
          <label className="block"><span className="label">Slug</span><input className="input" value={v.slug} onChange={(e) => setV({ ...v, slug: e.target.value })} /></label>
          <button className="btn-primary" disabled={pending || !v.name} onClick={() => start(async () => { const r = await createWorkspace(v); if (r.error) toast("error", r.error); else { toast("ok", "Workspace created"); setV({ name: "", slug: "" }); router.refresh(); } })}>Create</button>
        </div>
      ) : null}
      {node}
    </div>
  );
}
