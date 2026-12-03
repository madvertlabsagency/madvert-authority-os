import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { head, put } from "@vercel/blob";

/**
 * File storage, in order of preference:
 * 1. Supabase Storage when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set (private bucket).
 * 2. Vercel Blob when BLOB_READ_WRITE_TOKEN is set (added automatically when a Blob store is connected).
 *    Blob URLs are random and never sent to browsers; files are streamed through /api/files only.
 * 3. A local ./storage folder for development.
 */
const blob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const sb = () => (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? { url: process.env.SUPABASE_URL.replace(/\/$/, ""), key: process.env.SUPABASE_SERVICE_ROLE_KEY, bucket: process.env.SUPABASE_BUCKET || "authority-files" } : null);

export const ALLOWED_MIME: Record<string, { ext: string; max: number }> = {
  "video/webm": { ext: "webm", max: 200 * 1024 * 1024 },
  "video/mp4": { ext: "mp4", max: 200 * 1024 * 1024 },
  "video/quicktime": { ext: "mov", max: 200 * 1024 * 1024 },
  "audio/webm": { ext: "weba", max: 40 * 1024 * 1024 },
  "audio/mpeg": { ext: "mp3", max: 40 * 1024 * 1024 },
  "audio/mp4": { ext: "m4a", max: 40 * 1024 * 1024 },
  "audio/ogg": { ext: "ogg", max: 40 * 1024 * 1024 },
  "image/png": { ext: "png", max: 8 * 1024 * 1024 },
  "image/jpeg": { ext: "jpg", max: 8 * 1024 * 1024 },
  "image/webp": { ext: "webp", max: 8 * 1024 * 1024 },
  "application/pdf": { ext: "pdf", max: 20 * 1024 * 1024 },
};

export function checkFile(mime: string, size: number) {
  const base = mime.split(";")[0].trim();
  const rule = ALLOWED_MIME[base];
  if (!rule) return { ok: false as const, error: "This file type is not allowed." };
  if (size > rule.max) return { ok: false as const, error: `File is too large (max ${Math.round(rule.max / 1024 / 1024)} MB).` };
  return { ok: true as const, mime: base, ext: rule.ext };
}

export async function putFile(workspaceId: string, folder: string, data: Buffer, mime: string) {
  const c = checkFile(mime, data.length);
  if (!c.ok) throw new Error(c.error);
  const key = `${workspaceId}/${folder}/${Date.now()}-${randomBytes(8).toString("hex")}.${c.ext}`;
  const s = sb();
  if (s) {
    const res = await fetch(`${s.url}/storage/v1/object/${s.bucket}/${key}`, { method: "POST", headers: { Authorization: `Bearer ${s.key}`, "Content-Type": c.mime, "x-upsert": "false" }, body: new Uint8Array(data) });
    if (!res.ok) throw new Error(`Storage upload failed (${res.status})`);
  } else if (blob()) {
    const r = await put(key, data, { access: "public", contentType: c.mime, addRandomSuffix: true });
    return { key: r.pathname, mime: c.mime, size: data.length };
  } else {
    const p = path.join(process.cwd(), "storage", key);
    await mkdir(path.dirname(p), { recursive: true });
    await writeFile(p, data);
  }
  return { key, mime: c.mime, size: data.length };
}

export async function getFile(key: string): Promise<Buffer | null> {
  if (key.includes("..")) return null;
  const s = sb();
  if (s) {
    const res = await fetch(`${s.url}/storage/v1/object/${s.bucket}/${key}`, { headers: { Authorization: `Bearer ${s.key}` } });
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  }
  if (blob()) {
    try {
      const meta = await head(key);
      const res = await fetch(meta.url);
      return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
    } catch {
      return null;
    }
  }
  try {
    return await readFile(path.join(process.cwd(), "storage", key));
  } catch {
    return null;
  }
}
