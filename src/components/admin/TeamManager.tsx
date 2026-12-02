"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
import { addMember, removeMember, updateMember } from "@/app/actions/workspace";
import { ROLES } from "@/lib/roles";
import { CopyButton, Dialog, useConfirm, useToast } from "../client";

type M = { id: string; name: string; email: string; role: string; title: string | null; lastLoginAt: string | null; self: boolean };

export function TeamManager({ members, canManage }: { members: M[]; canManage: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, node } = useConfirm();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ name: "", email: "", role: "member", title: "" });
  const [temp, setTemp] = useState<{ email: string; pw: string } | null>(null);
  const roles = ROLES.filter((r) => r.id !== "super_admin");
  return (
    <>
      {canManage ? <div className="mb-4 flex justify-end"><button className="btn-primary" onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" /> Add team member</button></div> : null}
      {temp ? <div className="mb-4 rounded-xl border border-amber/40 bg-amber/10 p-4 text-[0.85rem]">Temporary password for <b>{temp.email}</b> (shown once, share it privately; they should change it via Forgot password): <code className="font-mono">{temp.pw}</code> <CopyButton text={temp.pw} /></div> : null}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Last login</th><th /></tr></thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td><span className="font-semibold">{m.name}</span>{m.title ? <span className="block text-[0.75rem] text-muted">{m.title}</span> : null}</td>
                <td>{m.email}</td>
                <td>{canManage && !m.self ? <select className="input !w-auto !py-1.5" value={m.role} disabled={pending} onChange={(e) => start(async () => { const r = await updateMember(m.id, e.target.value); if (r.error) toast("error", r.error); else router.refresh(); })}>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select> : roles.find((r) => r.id === m.role)?.name ?? m.role}</td>
                <td className="text-muted">{m.lastLoginAt ? new Date(m.lastLoginAt).toLocaleString("en-GB") : "Never"}</td>
                <td>{canManage && !m.self ? <button className="btn-ghost btn-sm text-red" onClick={async () => { if (await confirm(`Remove ${m.name} from this workspace?`)) start(async () => { const r = await removeMember(m.id); if (r.error) toast("error", r.error); else router.refresh(); }); }}>Remove</button> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {roles.map((r) => <div key={r.id} className="card p-4"><p className="font-semibold">{r.name}</p><p className="text-[0.8rem] text-muted">{r.description}</p></div>)}
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Add team member" footer={<><button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await addMember(v); if (r.error) toast("error", r.error); else { setOpen(false); if (r.tempPassword) setTemp({ email: v.email, pw: r.tempPassword }); else toast("ok", "Existing user added to this workspace"); setV({ name: "", email: "", role: "member", title: "" }); router.refresh(); } })}>Add</button></>}>
        <div className="space-y-3">
          <label className="block"><span className="label">Full name</span><input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
          <label className="block"><span className="label">Email</span><input className="input" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} /></label>
          <label className="block"><span className="label">Job title</span><input className="input" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} /></label>
          <label className="block"><span className="label">Role</span><select className="input" value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })}>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        </div>
      </Dialog>
      {node}
    </>
  );
}
