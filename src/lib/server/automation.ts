import "server-only";
import { dispatchWebhook } from "./webhooks";
import { FINAL_STAGES } from "@/lib/defaults";
import type { Ctx } from "./auth";
import { db } from "./db";
import { activity, notify } from "./log";
import { deliver } from "./messaging";
import { canRequest, createRequest, render, templateVars } from "./requests";

/** A context for background work (cron, triggers) that runs on behalf of the workspace. */
export async function systemCtx(workspaceId: string): Promise<Ctx> {
  const w = await db.workspace.findUniqueOrThrow({ where: { id: workspaceId } });
  return {
    user: { id: "system", name: "Automation", email: "system@authority-os", isSuperAdmin: false },
    role: "owner",
    workspace: { id: w.id, name: w.name, slug: w.slug, demoMode: w.demoMode, testMode: w.testMode, brandColor: w.brandColor, accentColor: w.accentColor, logoUrl: w.logoUrl, timezone: w.timezone },
    demo: w.demoMode ? {} : { isDemo: false },
  };
}

type LogLine = { at: string; step: number; type: string; result: string };
type Step = { type: string; config: Record<string, unknown> };

/** Starts every active automation in the workspace that listens to this trigger. */
const HOOK_EVENTS: Record<string, string> = { contact_created: "contact.created", review_verified: "review.verified", feedback_submitted: "feedback.submitted", testimonial_submitted: "testimonial.submitted" };

export async function fireTrigger(workspaceId: string, trigger: string, contactId: string, meta: Record<string, unknown> = {}) {
  if (HOOK_EVENTS[trigger]) await dispatchWebhook(workspaceId, HOOK_EVENTS[trigger], { contactId, ...meta }).catch(() => undefined);
  const autos = await db.automation.findMany({ where: { workspaceId, trigger, active: true } });
  for (const a of autos) {
    const cfg = a.triggerConfig as { tag?: string };
    if (trigger === "contact_tagged" && cfg.tag && meta.tag !== cfg.tag) continue;
    const running = await db.automationRun.findFirst({ where: { automationId: a.id, contactId, status: { in: ["running", "waiting"] } } });
    if (running) continue;
    const run = await db.automationRun.create({ data: { automationId: a.id, workspaceId, contactId, status: "running" } });
    await executeRun(run.id);
  }
}

async function evalCondition(ctx: Ctx, contactId: string, config: Record<string, unknown>) {
  const c = await db.contact.findFirst({ where: { id: contactId, workspaceId: ctx.workspace.id }, include: { consents: { orderBy: { createdAt: "desc" } }, reviews: true, requests: true } });
  if (!c) return false;
  switch (config.check) {
    case "consent": {
      const ch = String(config.channel ?? c.preferredChannel);
      const latest = c.consents.find((x) => x.channel === ch);
      return !c.optedOut && (latest ? latest.granted : true);
    }
    case "not_completed":
      return !c.optedOut && !FINAL_STAGES.includes(c.reviewStatus) && !["feedback", "testimonial"].includes(c.reviewStatus);
    case "clicked":
      return c.requests.some((r) => !!r.openedAt);
    case "reviewed_on":
      return c.reviews.some((r) => r.platform === config.platform);
    case "not_reviewed_on":
      return !c.reviews.some((r) => r.platform === config.platform);
    case "under_max_followups":
      return c.requests.every((r) => r.followUpCount < Number(config.max ?? 2));
    case "not_opted_out":
      return !c.optedOut;
    default:
      return true;
  }
}

async function runStep(ctx: Ctx, contactId: string, s: Step, isTest: boolean): Promise<{ result: string; stop?: boolean; waitUntil?: Date }> {
  const cfg = s.config;
  switch (s.type) {
    case "wait": {
      const ms = (Number(cfg.days ?? 0) * 24 + Number(cfg.hours ?? 0)) * 3600_000;
      return { result: `wait ${cfg.days ?? 0}d ${cfg.hours ?? 0}h`, waitUntil: new Date(Date.now() + (isTest ? 0 : ms)) };
    }
    case "condition": {
      const ok = await evalCondition(ctx, contactId, cfg);
      return { result: `condition ${cfg.check}: ${ok ? "passed" : "failed"}`, stop: !ok && cfg.stopIfFalse !== false };
    }
    case "send_email":
    case "send_sms":
    case "send_whatsapp": {
      const channel = s.type.replace("send_", "") as "email" | "sms" | "whatsapp";
      const tpl = await db.communicationTemplate.findFirst({ where: { workspaceId: ctx.workspace.id, OR: [{ id: String(cfg.templateId ?? "") }, { name: String(cfg.template ?? "") }] } });
      if (!tpl) return { result: "template not found", stop: true };
      const check = await canRequest(ctx, contactId, channel);
      if (!check.ok) return { result: `skipped: ${check.reason}`, stop: true };
      const { request, link } = await createRequest(ctx, { contactId, channel });
      const { vars, contact } = await templateVars(ctx, contactId, link);
      const body = render(tpl.body, vars);
      if (isTest) return { result: `TEST: would send ${channel}: ${body.slice(0, 80)}…` };
      if (channel === "whatsapp") {
        const r = await deliver(ctx, { contactId, channel, body, requestId: request.id });
        if (!r.ok) return { result: `failed: ${r.error}`, stop: true };
        await db.task.create({ data: { workspaceId: ctx.workspace.id, title: `Send WhatsApp review message to ${contact.firstName}`, description: `Open this chat and press send:\n${r.waUrl}`, priority: "high", dueAt: new Date(), relatedType: "contact", relatedId: contactId } });
        return { result: "WhatsApp prepared; task created for the team (manual send)" };
      }
      const r = await deliver(ctx, { contactId, channel, body, subject: tpl.subject ? render(tpl.subject, vars) : undefined, requestId: request.id });
      return r.ok ? { result: `${channel} ${r.status}` } : { result: `failed: ${r.error}`, stop: true };
    }
    case "update_status":
      if (!isTest) await db.contact.update({ where: { id: contactId }, data: cfg.stage ? { reviewStatus: String(cfg.stage) } : { status: String(cfg.status ?? "active") } });
      return { result: `status → ${cfg.stage ?? cfg.status}` };
    case "add_tag": {
      const c = await db.contact.findUnique({ where: { id: contactId } });
      if (c && !isTest && cfg.tag && !c.tags.includes(String(cfg.tag))) await db.contact.update({ where: { id: contactId }, data: { tags: [...c.tags, String(cfg.tag)] } });
      return { result: `tag ${cfg.tag}` };
    }
    case "create_task":
      if (!isTest) await db.task.create({ data: { workspaceId: ctx.workspace.id, title: String(cfg.title ?? "Follow up"), assignee: cfg.assignee ? String(cfg.assignee) : null, dueAt: new Date(Date.now() + Number(cfg.dueDays ?? 1) * 86400000), relatedType: "contact", relatedId: contactId } });
      return { result: `task: ${cfg.title}` };
    case "assign":
      if (!isTest) await db.contact.update({ where: { id: contactId }, data: { accountManager: String(cfg.assignee ?? "") } });
      return { result: `assigned to ${cfg.assignee}` };
    case "notify":
      if (!isTest) await notify(ctx.workspace.id, "automation", String(cfg.title ?? "Automation notification"), String(cfg.body ?? ""), `/contacts/${contactId}`);
      return { result: "notification sent" };
    case "update_campaign":
      if (!isTest && cfg.campaignId) await db.reviewCampaign.updateMany({ where: { id: String(cfg.campaignId), workspaceId: ctx.workspace.id }, data: { status: String(cfg.status ?? "completed") } });
      return { result: `campaign → ${cfg.status}` };
    case "stop":
      return { result: "stopped", stop: true };
    default:
      return { result: `unknown step ${s.type}`, stop: true };
  }
}

/** Runs (or resumes) one automation run until it finishes, stops or reaches a wait. */
export async function executeRun(runId: string) {
  const run = await db.automationRun.findUnique({ where: { id: runId }, include: { automation: { include: { steps: { orderBy: { position: "asc" } } } } } });
  if (!run || !run.contactId || ["completed", "stopped"].includes(run.status)) return;
  const ctx = await systemCtx(run.workspaceId);
  const log = [...((run.log as LogLine[]) ?? [])];
  let i = run.stepIndex;
  try {
    while (i < run.automation.steps.length) {
      const s = run.automation.steps[i];
      const r = await runStep(ctx, run.contactId, { type: s.type, config: (s.config as Record<string, unknown>) ?? {} }, run.isTest);
      log.push({ at: new Date().toISOString(), step: i, type: s.type, result: r.result });
      i++;
      if (r.stop) {
        await db.automationRun.update({ where: { id: runId }, data: { status: "stopped", stepIndex: i, log, resumeAt: null } });
        return;
      }
      if (r.waitUntil && r.waitUntil > new Date()) {
        await db.automationRun.update({ where: { id: runId }, data: { status: "waiting", stepIndex: i, log, resumeAt: r.waitUntil } });
        return;
      }
    }
    await db.automationRun.update({ where: { id: runId }, data: { status: "completed", stepIndex: i, log, resumeAt: null } });
  } catch (e) {
    log.push({ at: new Date().toISOString(), step: i, type: "error", result: e instanceof Error ? e.message : "error" });
    await db.automationRun.update({ where: { id: runId }, data: { status: "failed", stepIndex: i, log, error: e instanceof Error ? e.message : "error" } });
  }
}

/** Cron: resumes waiting runs, sends due campaign reminders and launches scheduled campaigns. */
export async function tick() {
  const now = new Date();
  const out = { runs: 0, reminders: 0, campaigns: 0 };
  const due = await db.automationRun.findMany({ where: { status: "waiting", resumeAt: { lte: now } }, take: 200 });
  for (const r of due) {
    await db.automationRun.update({ where: { id: r.id }, data: { status: "running" } });
    await executeRun(r.id);
    out.runs++;
  }

  const reqs = await db.reviewRequest.findMany({ where: { nextFollowUpAt: { lte: now }, stage: { in: ["sent", "opened", "visited"] }, campaign: { status: "active" } }, include: { campaign: true, contact: true }, take: 200 });
  for (const r of reqs) {
    const c = r.campaign!;
    if (r.followUpCount >= c.maxFollowUps || r.contact.optedOut) {
      await db.reviewRequest.update({ where: { id: r.id }, data: { nextFollowUpAt: null } });
      continue;
    }
    const ctx = await systemCtx(r.workspaceId);
    const tpl = await db.communicationTemplate.findFirst({ where: { workspaceId: r.workspaceId, channel: r.channel, purpose: "reminder" }, orderBy: { isDemo: "asc" } });
    if (!tpl) {
      await db.reviewRequest.update({ where: { id: r.id }, data: { nextFollowUpAt: null } });
      continue;
    }
    const { vars } = await templateVars(ctx, r.contactId, `${process.env.APP_URL ?? ""}/r/`);
    const { link } = await createRequest(ctx, { contactId: r.contactId, campaignId: c.id, channel: r.channel });
    vars.review_link = link;
    const body = render(tpl.body, vars);
    if (r.channel === "whatsapp") {
      const res = await deliver(ctx, { contactId: r.contactId, channel: "whatsapp", body, requestId: r.id, campaignFollowUps: c.followUps as number[] });
      if (res.ok) await db.task.create({ data: { workspaceId: r.workspaceId, title: `Send WhatsApp reminder to ${r.contact.firstName}`, description: `Open and press send:\n${res.waUrl}`, priority: "normal", dueAt: now, relatedType: "contact", relatedId: r.contactId } });
    } else await deliver(ctx, { contactId: r.contactId, channel: r.channel as "email", body, subject: tpl.subject ? render(tpl.subject, vars) : undefined, requestId: r.id, campaignFollowUps: c.followUps as number[] });
    out.reminders++;
  }

  const scheduled = await db.reviewCampaign.findMany({ where: { status: "scheduled", approvedAt: { not: null }, sendAt: { lte: now } } });
  for (const c of scheduled) {
    await db.reviewCampaign.update({ where: { id: c.id }, data: { status: "active" } });
    await activity(c.workspaceId, "Automation", "launched", "campaign", c.id, `Scheduled campaign ${c.name} started`);
    out.campaigns++;
    // members are processed by the same sender used on approval
    const ctx = await systemCtx(c.workspaceId);
    const tpl = await db.communicationTemplate.findFirst({ where: { id: c.templateId ?? "" } });
    const members = await db.campaignMember.findMany({ where: { campaignId: c.id, status: "added" }, include: { contact: true } });
    for (const m of members) {
      const check = await canRequest(ctx, m.contactId, c.channel);
      if (!check.ok || !tpl) {
        await db.campaignMember.update({ where: { id: m.id }, data: { status: "skipped" } });
        continue;
      }
      const { request, link } = await createRequest(ctx, { contactId: m.contactId, pageId: c.pageId, campaignId: c.id, channel: c.channel });
      const { vars } = await templateVars(ctx, m.contactId, link);
      const res = await deliver(ctx, { contactId: m.contactId, channel: c.channel as "email", body: render(tpl.body, vars), subject: tpl.subject ? render(tpl.subject, vars) : undefined, requestId: request.id, campaignFollowUps: c.followUps as number[] });
      await db.campaignMember.update({ where: { id: m.id }, data: { status: res.ok ? "sent" : "failed" } });
      if (res.ok && res.waUrl) await db.task.create({ data: { workspaceId: c.workspaceId, title: `Send WhatsApp review request to ${m.contact.firstName}`, description: `Open and press send:\n${res.waUrl}`, priority: "high", dueAt: now, relatedType: "contact", relatedId: m.contactId } });
    }
  }
  // Retention: delete message bodies older than the workspace setting (0 = keep). Consent records are untouched.
  const ret = await db.appSetting.findMany({ where: { key: "retention_days" } });
  for (const r of ret) {
    const days = Number(r.value);
    if (days > 0) await db.message.deleteMany({ where: { workspaceId: r.workspaceId, createdAt: { lt: new Date(now.getTime() - days * 86400000) } } });
  }
  return out;
}
