import "server-only";
import type { Ctx } from "./auth";
import { db } from "./db";
import { RESOURCES, type Field, type Resource } from "@/lib/resources";

type Delegate = {
  findMany: (a: unknown) => Promise<Record<string, unknown>[]>;
  count: (a: unknown) => Promise<number>;
  findFirst: (a: unknown) => Promise<Record<string, unknown> | null>;
  create: (a: unknown) => Promise<Record<string, unknown>>;
  update: (a: unknown) => Promise<Record<string, unknown>>;
  updateMany: (a: unknown) => Promise<{ count: number }>;
  deleteMany: (a: unknown) => Promise<{ count: number }>;
};
export const delegate = (r: Resource) => (db as unknown as Record<string, Delegate>)[r.model];

export function getResource(key: string) {
  const r = RESOURCES[key];
  if (!r) throw new Error(`Unknown resource ${key}`);
  return r;
}

export type ListParams = { q?: string; sort?: string; dir?: string; page?: number; per?: number; filters?: Record<string, string> };

/** Base where clause: tenant, demo visibility and soft delete. Every query starts here. */
export function scopeWhere(r: Resource, ctx: Ctx) {
  return { workspaceId: ctx.workspace.id, ...(r.demo ? ctx.demo : {}), ...(r.softDelete ? { deletedAt: null } : {}), ...(r.baseWhere ?? {}) };
}

export function buildWhere(r: Resource, ctx: Ctx, p: ListParams) {
  const where: Record<string, unknown> = scopeWhere(r, ctx);
  if (p.q?.trim()) where.OR = r.search.map((k) => ({ [k]: { contains: p.q!.trim(), mode: "insensitive" } }));
  for (const [k, v] of Object.entries(p.filters ?? {})) {
    const f = r.fields.find((x) => x.key === k);
    if (!f || v === "" || v == null) continue;
    if (f.type === "bool") where[k] = v === "true";
    else if (f.type === "tags") where[k] = { has: v };
    else if (f.type === "rating" || f.type === "number") where[k] = Number(v);
    else where[k] = v;
  }
  return where;
}

export async function listRecords(r: Resource, ctx: Ctx, p: ListParams) {
  const per = Math.min(Math.max(p.per ?? 25, 5), 200);
  const page = Math.max(p.page ?? 1, 1);
  const sortable = new Set([...r.fields.map((f) => f.key), "createdAt", "updatedAt"]);
  const field = p.sort && sortable.has(p.sort) ? p.sort : r.sort.field;
  const dir = p.dir === "asc" || p.dir === "desc" ? p.dir : r.sort.dir;
  const where = buildWhere(r, ctx, p);
  const d = delegate(r);
  const q = (orderBy: unknown) => d.findMany({ where, orderBy, skip: (page - 1) * per, take: per });
  // "nulls last" is only valid on optional columns; required columns fall back to a plain sort.
  const rowsP = q([{ [field]: { sort: dir, nulls: "last" } }, { id: "asc" }]).catch(() => q([{ [field]: dir }, { id: "asc" }]));
  const [rows, total] = await Promise.all([rowsP, d.count({ where })]);
  return { rows, total, page, per, sort: field, dir };
}

/** Converts form or CSV strings into typed values; throws a readable error for bad input. */
export function coerce(r: Resource, input: Record<string, unknown>, partial = false) {
  const out: Record<string, unknown> = {};
  for (const f of r.fields) {
    if (f.readonly) continue;
    if (!(f.key in input)) {
      if (!partial && f.required) throw new Error(`${f.label} is required.`);
      continue;
    }
    out[f.key] = coerceField(f, input[f.key]);
    if (f.required && (out[f.key] === null || out[f.key] === "")) throw new Error(`${f.label} is required.`);
  }
  return out;
}

function coerceField(f: Field, raw: unknown) {
  const s = typeof raw === "string" ? raw.trim() : raw;
  if (s === "" || s === undefined || s === null) return f.type === "tags" ? [] : f.type === "bool" ? false : null;
  switch (f.type) {
    case "bool":
      return s === true || s === "true" || s === "on" || s === "1" || s === "yes";
    case "number":
    case "rating": {
      const n = Number(s);
      if (Number.isNaN(n)) throw new Error(`${f.label} must be a number.`);
      if (f.type === "rating" && (n < 0 || n > 5)) throw new Error(`${f.label} must be between 0 and 5.`);
      return n;
    }
    case "date": {
      const d = new Date(String(s));
      if (Number.isNaN(d.getTime())) throw new Error(`${f.label} is not a valid date.`);
      return d;
    }
    case "tags":
      return (Array.isArray(s) ? s : String(s).split(/[,;|]/)).map((x) => String(x).trim()).filter(Boolean);
    case "url":
      if (!/^https?:\/\//i.test(String(s))) throw new Error(`${f.label} must start with http:// or https://`);
      return String(s).slice(0, 2000);
    case "email":
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s))) throw new Error(`${f.label} is not a valid email.`);
      return String(s).toLowerCase().slice(0, 320);
    case "select":
      if (f.options && !f.options.some((o) => o.value === s)) throw new Error(`${f.label}: "${s}" is not a valid option.`);
      return String(s);
    default:
      return String(s).slice(0, f.type === "textarea" ? 20000 : 1000);
  }
}

const CREATE_DEFAULTS: Record<string, Record<string, unknown>> = { segment: { filters: {} } };

export async function createRecord(r: Resource, ctx: Ctx, input: Record<string, unknown>) {
  const data = coerce(r, input);
  if (r.model === "contact") {
    const or = [data.email ? { email: data.email } : null, data.phone ? { phone: data.phone } : null, data.whatsapp ? { whatsapp: data.whatsapp } : null].filter(Boolean);
    if (or.length) {
      const dup = await db.contact.findFirst({ where: { workspaceId: ctx.workspace.id, deletedAt: null, OR: or as object[] } });
      if (dup) throw new Error(`Possible duplicate: ${dup.firstName} ${dup.lastName ?? ""} already has this email or phone.`);
    }
  }
  return delegate(r).create({ data: { ...CREATE_DEFAULTS[r.model], ...data, workspaceId: ctx.workspace.id } });
}

export async function updateRecord(r: Resource, ctx: Ctx, id: string, input: Record<string, unknown>) {
  const existing = await delegate(r).findFirst({ where: { id, ...scopeWhere(r, ctx) } });
  if (!existing) throw new Error("Record not found.");
  return delegate(r).update({ where: { id }, data: coerce(r, input, true) });
}

export async function deleteRecords(r: Resource, ctx: Ctx, ids: string[]) {
  const where = { id: { in: ids }, workspaceId: ctx.workspace.id };
  if (r.softDelete) return delegate(r).updateMany({ where, data: { deletedAt: new Date() } });
  return delegate(r).deleteMany({ where });
}

export function toCsvValue(v: unknown) {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.join("; ");
  if (typeof v === "object" && "toString" in (v as object)) return String(v);
  return String(v);
}

export async function exportCsv(r: Resource, ctx: Ctx, p: ListParams) {
  const rows = await delegate(r).findMany({ where: buildWhere(r, ctx, p), orderBy: { [r.sort.field]: r.sort.dir }, take: 20000 });
  const cols = ["id", ...r.fields.map((f) => f.key), "createdAt"];
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return [cols.join(","), ...rows.map((row) => cols.map((c) => esc(toCsvValue(row[c]))).join(","))].join("\n");
}
