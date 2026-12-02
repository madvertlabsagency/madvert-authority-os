import { IntegrationCard } from "@/components/integrations/IntegrationCard";
import { Webhooks } from "@/components/integrations/Webhooks";
import { Notice, PageHeader, Section } from "@/components/ui";
import { INTEGRATIONS } from "@/lib/defaults";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { WEBHOOK_EVENTS } from "@/lib/server/webhooks";

export const metadata = { title: "Integrations" };

export default async function IntegrationsPage() {
  const ctx = await getCtx();
  const [cfgs, hooks] = await Promise.all([db.integrationConfig.findMany({ where: { workspaceId: ctx.workspace.id } }), db.webhook.findMany({ where: { workspaceId: ctx.workspace.id }, orderBy: { createdAt: "desc" } })]);
  const canManage = can(ctx.role, "workspace.manage");
  const groups = [...new Set(INTEGRATIONS.map((i) => i.group))];
  const env = { resend: !!process.env.RESEND_API_KEY, supabase: !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) };
  return (
    <>
      <PageHeader eyebrow="Management" title="Integrations" description="Connect the services Authority OS works with. A service shows Connected only after a real test call succeeds." />
      {env.resend || env.supabase ? <Notice tone="blue">Server environment provides: {[env.resend && "Resend email", env.supabase && "Supabase Storage"].filter(Boolean).join(", ")}. Workspace settings below override them.</Notice> : null}
      {groups.map((g) => (
        <section key={g} className="mt-6">
          <h2 className="eyebrow mb-3">{g}</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {INTEGRATIONS.filter((i) => i.group === g).map((d) => {
              const c = cfgs.find((x) => x.provider === d.key);
              return <IntegrationCard key={d.key} d={d} canManage={canManage} state={c ? { status: c.status, config: c.config as Record<string, string>, hasSecret: !!c.secretEnc, lastTestAt: c.lastTestAt?.toISOString() ?? null, lastError: c.lastError } : null} />;
            })}
          </div>
        </section>
      ))}
      <Section title="Outgoing webhooks" className="mt-8" description="Signed (HMAC SHA-256, header x-madvert-signature) JSON events for your own systems.">
        <Webhooks hooks={hooks.map((h) => ({ id: h.id, name: h.name, url: h.url, events: h.events, lastStatus: h.lastStatus }))} events={WEBHOOK_EVENTS} canManage={canManage} />
      </Section>
    </>
  );
}
