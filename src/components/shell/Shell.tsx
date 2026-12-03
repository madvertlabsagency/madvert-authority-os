"use client";

import { Activity, AtSign, BadgeCheck, Bell, BookOpenText, Boxes, Building2, CalendarClock, CheckSquare, Circle, Compass, FileBarChart, FileText, Filter, FlaskConical, Gauge, History, Inbox, KanbanSquare, LayoutDashboard, LayoutTemplate, Link2, ListChecks, Mail, MapPin, Megaphone, Menu, MessageCircle, MessageSquareText, MessageSquareWarning, MessagesSquare, Moon, Newspaper, PanelLeftClose, PanelLeftOpen, PanelsTopLeft, Plug, Quote, Route, ScanSearch, Search, Settings, Smartphone, Sparkles, Star, Sun, Swords, Target, UserCog, Users, Workflow } from "lucide-react";

const Icons = { Activity, AtSign, BadgeCheck, Bell, BookOpenText, Boxes, Building2, CalendarClock, CheckSquare, Circle, Compass, FileBarChart, FileText, Filter, FlaskConical, Gauge, History, Inbox, KanbanSquare, LayoutDashboard, LayoutTemplate, Link2, ListChecks, Mail, MapPin, Megaphone, Menu, MessageCircle, MessageSquareText, MessageSquareWarning, MessagesSquare, Moon, Newspaper, PanelLeftClose, PanelLeftOpen, PanelsTopLeft, Plug, Quote, Route, ScanSearch, Search, Settings, Smartphone, Sparkles, Star, Sun, Swords, Target, UserCog, Users, Workflow };
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { switchWorkspace, setDemoMode } from "@/app/actions/workspace";
import { logout } from "@/app/actions/auth";
import { ALL_NAV, NAV } from "@/lib/nav";
import { motion, useReducedMotion } from "framer-motion";
import { useToast } from "../client";
import { Icon3D, ICON_TONES, type IconTone } from "../Icon3D";

export const GROUP_TONE: IconTone[] = ["brand", "blue", "violet", "cyan", "emerald", "pink", "amber"];

type Ws = { id: string; name: string };
type Props = {
  children: ReactNode;
  user: { name: string; email: string };
  workspace: { id: string; name: string; demoMode: boolean; testMode: boolean };
  workspaces: Ws[];
  unread: number;
  role: string;
};

export function Icon({ name, className = "h-4 w-4" }: { name: string; className?: string }) {
  const C = (Icons as Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>>)[name] ?? Icons.Circle;
  return <C className={className} strokeWidth={1.75} />;
}

export function Shell({ children, user, workspace, workspaces, unread, role, initialTheme, initialCollapsed }: Props & { initialTheme: "dark" | "light"; initialCollapsed: boolean }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const router = useRouter();
  const toast = useToast();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [mobile, setMobile] = useState(false);
  const [palette, setPalette] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(initialTheme);
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    // Close the mobile drawer when the route changes (state adjusted during render, no effect needed).
    setLastPath(pathname);
    setMobile(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.cookie = `mao-theme=${next}; path=/; max-age=31536000; samesite=lax`;
  };
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname === href || (pathname.startsWith(href + "/") && !ALL_NAV.some((n) => n.href !== href && n.href.startsWith(href + "/") && pathname.startsWith(n.href))));

  const nav = (
    <nav className="flex-1 overflow-y-auto px-2.5 pb-6" aria-label="Main">
      {NAV.map((g, gi) => (
        <div key={g.label} className="mt-4">
          {!collapsed ? <p className="px-2.5 pb-1.5 text-[0.64rem] font-semibold tracking-[0.16em] text-faint uppercase">{g.label}</p> : <div className="mx-3 mb-2 border-t border-line" />}
          {g.items.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              title={collapsed ? i.label : undefined}
              aria-current={active(i.href) ? "page" : undefined}
              className={`group relative flex items-center gap-2.5 rounded-xl px-2 py-[5px] text-[0.84rem] transition ${active(i.href) ? "bg-card font-semibold text-fg shadow-[0_6px_18px_-10px_rgba(10,60,160,0.35)] ring-1 ring-line" : "text-muted hover:bg-card/70 hover:text-fg"} ${collapsed ? "justify-center" : ""}`}
            >
              {active(i.href) ? <span className="absolute top-2 bottom-2 -left-2.5 w-[3px] rounded-r bg-grad" /> : null}
              {active(i.href) ? (
                <Icon3D tone={GROUP_TONE[gi % GROUP_TONE.length]} size={28}><Icon name={i.icon} className="h-[15px] w-[15px]" /></Icon3D>
              ) : (
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[30%] bg-elev transition group-hover:scale-105" style={{ color: ICON_TONES[GROUP_TONE[gi % GROUP_TONE.length]][1] }}>
                  <Icon name={i.icon} className="h-[15px] w-[15px]" />
                </span>
              )}
              {!collapsed ? <span className="truncate">{i.label}</span> : null}
              {!collapsed && i.href === "/notifications" && unread ? <span className="ml-auto rounded-full bg-blue px-1.5 text-[0.65rem] font-bold text-[#04101f]">{unread}</span> : null}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );

  const brand = (
    <Link href="/" className={`block px-4 pt-5 pb-3 ${collapsed ? "px-2" : ""}`} aria-label="MADVERT LABS Authority OS home">
      {collapsed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/brand/icon-64.png" alt="MADVERT LABS" className="mx-auto h-9 w-9 rounded-lg" />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-dark.png" alt="MADVERT LABS" className="hidden h-auto w-[150px] dark:block" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-light.png" alt="MADVERT LABS" className="block h-auto w-[150px] dark:hidden" />
          <span className="mt-2 flex items-center gap-1.5 text-[0.68rem] font-semibold tracking-[0.18em] text-faint uppercase">
            <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-60" /><span className="relative h-1.5 w-1.5 rounded-full bg-cyan" /></span> Authority OS
          </span>
        </>
      )}
    </Link>
  );


  return (
    <div className="mesh flex min-h-dvh">
      <span aria-hidden className="aurora-3" />
      <span aria-hidden className="grid-bg" />
      <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-[var(--glass)] backdrop-blur-2xl transition-[width] lg:flex ${collapsed ? "w-[68px]" : "w-[252px]"}`}>
        {brand}
        {nav}
        <button
          className="m-2.5 btn-ghost btn-sm"
          onClick={() => {
            setCollapsed(!collapsed);
            try {
              document.cookie = `mao-collapsed=${collapsed ? "0" : "1"}; path=/; max-age=31536000; samesite=lax`;
            } catch {}
          }}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <Icons.PanelLeftOpen className="h-4 w-4" /> : <Icons.PanelLeftClose className="h-4 w-4" />}
          {!collapsed ? "Collapse" : null}
        </button>
      </aside>

      {mobile ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-[#0a1330]/40 backdrop-blur-sm" onClick={() => setMobile(false)} />
          <motion.aside initial={{ x: -300 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 320, damping: 32 }} className="relative flex h-full w-[284px] max-w-[86vw] flex-col border-r border-line bg-bg">
            {brand}
            {nav}
          </motion.aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-[var(--glass)] px-3 py-2.5 backdrop-blur-xl sm:px-5">
          <button className="btn-ghost btn-sm lg:hidden" onClick={() => setMobile(true)} aria-label="Open navigation">
            <Icons.Menu className="h-5 w-5" />
          </button>
          <select
            aria-label="Workspace"
            className="input !w-auto min-w-0 max-w-[118px] !py-1.5 text-[0.82rem] font-semibold sm:max-w-[170px]"
            value={workspace.id}
            onChange={async (e) => {
              await switchWorkspace(e.target.value);
              router.refresh();
            }}
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <button className="input hidden !w-auto min-w-[260px] items-center gap-2 !py-1.5 text-left text-[0.82rem] text-faint md:flex" onClick={() => setPalette(true)}>
            <Icons.Search className="h-4 w-4" /> Search or jump to…
            <kbd className="ml-auto rounded border border-line-strong px-1.5 text-[0.68rem]">Ctrl K</kbd>
          </button>
          <button className="btn-ghost btn-sm md:hidden" onClick={() => setPalette(true)} aria-label="Search">
            <Icons.Search className="h-4 w-4" />
          </button>
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
            {["owner", "super_admin", "manager"].includes(role) ? (
              <button
                className={`chip cursor-pointer ${workspace.demoMode ? "border-violet/40 bg-violet/15 text-[#b3a5ff]" : "border-line-strong bg-elev text-muted"}`}
                title="Demo Mode shows fictional sample records alongside real ones. Turn it off to see only real data."
                onClick={async () => {
                  await setDemoMode(!workspace.demoMode);
                  toast("info", workspace.demoMode ? "Demo Mode off: showing real records only" : "Demo Mode on: sample records are visible and labelled");
                  router.refresh();
                }}
              >
                <Icons.FlaskConical className="h-3 w-3" /> <span className="hidden sm:inline">Demo {workspace.demoMode ? "on" : "off"}</span><span className="sr-only sm:hidden">Demo {workspace.demoMode ? "on" : "off"}</span>
              </button>
            ) : null}
            {workspace.testMode ? (
              <Link href="/settings" className="chip hidden border-amber/40 bg-amber/10 text-amber sm:inline-flex" title="No live messages are sent while Test Mode is on">
                Test mode
              </Link>
            ) : null}
            <Link href="/notifications" className="btn-ghost btn-sm relative" aria-label={`Notifications, ${unread} unread`}>
              <Icons.Bell className="h-4 w-4" />
              {unread ? <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-cyan" /> : null}
            </Link>
            <button className="btn-ghost btn-sm hidden sm:inline-flex" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "dark" ? <Icons.Sun className="h-4 w-4" /> : <Icons.Moon className="h-4 w-4" />}
            </button>
            <details className="relative">
              <summary className="btn-ghost btn-sm list-none [&::-webkit-details-marker]:hidden" aria-label="Account">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-grad text-[0.72rem] font-bold text-[#04101f]">{user.name.slice(0, 1)}</span>
              </summary>
              <div className="card absolute right-0 z-40 mt-2 w-60 p-2 text-[0.85rem]">
                <p className="px-2 pt-1 font-semibold">{user.name}</p>
                <p className="px-2 pb-2 text-[0.78rem] text-muted">{user.email}</p>
                <Link href="/settings" className="block rounded-md px-2 py-1.5 hover:bg-elev">
                  Settings
                </Link>
                <button type="button" onClick={toggleTheme} className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-elev sm:hidden">
                  {theme === "dark" ? "Light theme" : "Dark theme"}
                </button>
                <form action={logout}>
                  <button className="w-full rounded-md px-2 py-1.5 text-left text-red hover:bg-elev">Sign out</button>
                </form>
              </div>
            </details>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1500px] flex-1 px-3 py-6 sm:px-6 lg:px-8">
          <motion.div key={pathname} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
            {children}
          </motion.div>
        </main>
      </div>
      {palette ? <CommandPalette onClose={() => setPalette(false)} /> : null}
    </div>
  );
}

function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const [records, setRecords] = useState<{ href: string; label: string; group: string }[]>([]);
  const items = useMemo(() => {
    const nav = ALL_NAV.filter((n) => !q || `${n.label} ${n.keywords ?? ""} ${n.group}`.toLowerCase().includes(q.toLowerCase())).map((n) => ({ href: n.href, label: n.label, group: n.group }));
    return [...nav.slice(0, q ? 8 : 12), ...(q.trim().length < 2 ? [] : records)];
  }, [q, records]);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctl.signal });
        if (r.ok) setRecords(await r.json());
      } catch {}
    }, 200);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };
  return (
    <div className="fixed inset-0 z-[95] flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label="Command palette">
      <div className="card w-full max-w-xl overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Icons.Search className="h-4 w-4 text-faint" />
          <input
            autoFocus
            className="w-full bg-transparent py-3.5 text-[0.95rem] outline-none placeholder:text-faint"
            placeholder="Search pages, contacts, reviews…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setI(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") setI((v) => Math.min(v + 1, items.length - 1));
              if (e.key === "ArrowUp") setI((v) => Math.max(v - 1, 0));
              if (e.key === "Enter" && items[i]) go(items[i].href);
            }}
            aria-label="Search"
          />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
          {items.length === 0 ? <li className="px-3 py-6 text-center text-[0.85rem] text-muted">No matches</li> : null}
          {items.map((it, k) => (
            <li key={`${it.href}-${k}`} role="option" aria-selected={k === i}>
              <button onMouseEnter={() => setI(k)} onClick={() => go(it.href)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[0.86rem] ${k === i ? "bg-elev text-fg" : "text-muted"}`}>
                <span>{it.label}</span>
                <span className="text-[0.72rem] text-faint">{it.group}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
