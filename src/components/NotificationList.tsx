"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markNotifications } from "@/app/actions/comms";

type N = { id: string; title: string; body: string | null; href: string | null; type: string; readAt: string | null; createdAt: string; isDemo: boolean };
export function NotificationList({ items }: { items: N[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="card">
      <div className="flex justify-between border-b border-line px-4 py-3">
        <span className="text-[0.85rem] text-muted">{items.filter((i) => !i.readAt).length} unread</span>
        <button className="btn-ghost btn-sm" disabled={pending} onClick={() => start(async () => { await markNotifications("all"); router.refresh(); })}>Mark all read</button>
      </div>
      <ul className="divide-y divide-line">
        {items.map((n) => (
          <li key={n.id} className={`flex items-start gap-3 px-4 py-3 ${n.readAt ? "opacity-60" : ""}`}>
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.readAt ? "bg-line-strong" : "bg-cyan"}`} />
            <Link href={n.href ?? "#"} onClick={() => !n.readAt && markNotifications([n.id])} className="flex-1">
              <p className="text-[0.88rem] font-semibold">{n.title} {n.isDemo ? <span className="text-[0.7rem] text-[#a593ff]">demo</span> : null}</p>
              {n.body ? <p className="text-[0.8rem] text-muted">{n.body}</p> : null}
              <p className="text-[0.72rem] text-faint">{n.type.replace(/_/g, " ")} · {new Date(n.createdAt).toLocaleString("en-GB")}</p>
            </Link>
          </li>
        ))}
        {!items.length ? <li className="px-4 py-10 text-center text-muted">No notifications.</li> : null}
      </ul>
    </div>
  );
}
