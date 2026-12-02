"use client";

import { useState, useTransition } from "react";
import { ListPlus } from "lucide-react";
import { createTask } from "@/app/actions/comms";
import { useToast } from "../client";

export function TaskButton({ title, description, relatedType, relatedId, priority }: { title: string; description?: string; relatedType?: string; relatedId?: string; priority?: "high" | "normal" | "low" }) {
  const toast = useToast();
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  return (
    <button className="btn-ghost btn-sm shrink-0" disabled={pending || done} onClick={() => start(async () => { const r = await createTask({ title, description, relatedType, relatedId, priority }); if (r.error) toast("error", r.error); else { setDone(true); toast("ok", "Task created"); } })}>
      <ListPlus className="h-3.5 w-3.5" /> {done ? "Added" : "Task"}
    </button>
  );
}
