import { db } from "@/lib/server/db";
import { notify } from "@/lib/server/log";
import { recordEvent } from "@/lib/server/portal";
import { checkFile, putFile } from "@/lib/server/storage";
import { portalContext } from "../_shared";

const SCOPES = ["website", "social", "advertising", "case_study", "internal_only"];

/** Multipart: fields name, designation, company, body, answers (JSON), consents (JSON array), type; optional file "media". */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  if (!form) return Response.json({ error: "Invalid submission" }, { status: 400 });
  if (String(form.get("website") ?? "")) return Response.json({ ok: true }); // honeypot
  const ctx = await portalContext({ token: String(form.get("token") ?? "") || undefined, pageId: String(form.get("pageId") ?? "") || undefined });
  if ("error" in ctx) return Response.json({ error: ctx.error }, { status: ctx.status });

  const name = String(form.get("name") ?? ctx.name ?? "").trim().slice(0, 120);
  const body = String(form.get("body") ?? "").trim().slice(0, 8000);
  const type = ["written", "video", "audio"].includes(String(form.get("type"))) ? String(form.get("type")) : "written";
  if (!name) return Response.json({ error: "Please add your name." }, { status: 400 });
  const file = form.get("media");
  if (type === "written" && body.length < 10) return Response.json({ error: "Please write at least a sentence." }, { status: 400 });
  if (type !== "written" && !(file instanceof File)) return Response.json({ error: "Please record or upload your video or audio." }, { status: 400 });
  let consents: string[] = [];
  let answers: Record<string, string> = {};
  try {
    consents = (JSON.parse(String(form.get("consents") ?? "[]")) as string[]).filter((s) => SCOPES.includes(s));
    answers = JSON.parse(String(form.get("answers") ?? "{}"));
  } catch {}

  let stored: { key: string; mime: string; size: number } | null = null;
  if (file instanceof File) {
    const c = checkFile(file.type || "application/octet-stream", file.size);
    if (!c.ok) return Response.json({ error: c.error }, { status: 400 });
    stored = await putFile(ctx.workspaceId, "testimonials", Buffer.from(await file.arrayBuffer()), file.type);
  }
  const t = await db.testimonial.create({
    data: {
      workspaceId: ctx.workspaceId,
      contactId: ctx.contactId,
      requestId: ctx.requestId,
      type,
      name,
      designation: String(form.get("designation") ?? "").slice(0, 120) || null,
      companyName: String(form.get("company") ?? "").slice(0, 160) || null,
      body: body || null,
      answers,
      status: "pending",
      consents: { create: SCOPES.map((scope) => ({ scope, granted: consents.includes(scope) })) },
      ...(stored ? { files: { create: { kind: type, storageKey: stored.key, mime: stored.mime, size: stored.size } } } : {}),
    },
  });
  await recordEvent(ctx.workspaceId, ctx.requestId, "testimonial", { type, testimonialId: t.id });
  await notify(ctx.workspaceId, "testimonial", `New ${type} testimonial from ${name}`, body.slice(0, 120), `/testimonials/${t.id}`);
  return Response.json({ ok: true });
}
