"use client";

import { usePathname } from "next/navigation";
import { ALL_NAV, NAV } from "@/lib/nav";
import { Icon3D } from "../Icon3D";
import { GROUP_TONE, Icon } from "./Shell";

/** 3D page icon matching the sidebar entry for the current route. */
export function PageIcon() {
  const path = usePathname();
  const item = [...ALL_NAV].sort((a, b) => b.href.length - a.href.length).find((n) => (n.href === "/" ? path === "/" : path === n.href || path.startsWith(n.href + "/")));
  const gi = Math.max(0, NAV.findIndex((g) => g.label === item?.group));
  return (
    <Icon3D tone={GROUP_TONE[gi % GROUP_TONE.length]} size={46} className="float mt-1 hidden sm:grid">
      <Icon name={item?.icon ?? "Sparkles"} className="h-5 w-5" />
    </Icon3D>
  );
}
