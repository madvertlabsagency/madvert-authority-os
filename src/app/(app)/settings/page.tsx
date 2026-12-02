import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { PageHeader, Section } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Settings" };

const EXPORTS = [["contacts", "Customers"], ["companies", "Companies"], ["reviews", "Reviews"], ["feedback", "Private feedback"], ["testimonials", "Testimonials"], ["mentions", "Brand mentions"], ["backlinks", "Backlinks"], ["prompts", "AI prompts"], ["tasks", "Tasks"]];

export default async function SettingsPage() {
  const ctx = await getCtx();
  const rows = await db.appSetting.findMany({ where: { workspaceId: ctx.workspace.id } });
  const get = <T,>(k: string, d: T): T => (rows.find((r) => r.key === k)?.value as T) ?? d;
  const w = ctx.workspace;
  return (
    <>
      <PageHeader eyebrow="Management" title="Settings" description="Workspace branding, safety switches, request rules, notifications and data export." />
      <SettingsPanel
        canManage={can(ctx.role, "workspace.manage")}
        canDemo={can(ctx.role, "campaigns.approve")}
        ws={{ name: w.name, brandColor: w.brandColor, accentColor: w.accentColor, timezone: w.timezone, logoUrl: w.logoUrl ?? "", demoMode: w.demoMode, testMode: w.testMode }}
        settings={{ retention_days: get("retention_days", 0), token_days: get("token_days", 30), max_follow_ups: get("max_follow_ups", 2), frequency_days: get("frequency_days", 90), notification_prefs: get("notification_prefs", {}) }}
      />
      <Section title="Export your data" className="mt-6" description="CSV exports of every record type. Respects Demo Mode.">
        <div className="flex flex-wrap gap-2">{EXPORTS.map(([k, l]) => <a key={k} className="btn-secondary btn-sm" href={`/api/export/${k}`}>{l}</a>)}</div>
      </Section>
    </>
  );
}
