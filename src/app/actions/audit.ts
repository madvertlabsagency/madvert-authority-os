"use server";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { requirePermission } from "@/lib/server/auth";
import { rateLimit } from "@/lib/server/rate-limit";

export type Check = { key: string; label: string; status: "pass" | "warn" | "fail"; detail: string; fix?: string };
export type AuditResult = { error?: string; url?: string; status?: number; ms?: number; checks?: Check[]; score?: number };

const privateIp = (ip: string) => /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|fc|fd|fe80)/i.test(ip);

async function safeFetch(u: URL) {
  if (!/^https?:$/.test(u.protocol)) throw new Error("Only http and https URLs can be audited.");
  const host = u.hostname;
  const ips = isIP(host) ? [host] : (await lookup(host, { all: true })).map((a) => a.address);
  if (!ips.length || ips.some(privateIp)) throw new Error("That address is not publicly reachable.");
  return fetch(u, { redirect: "follow", signal: AbortSignal.timeout(12000), headers: { "user-agent": "MadvertAuthorityAudit/1.0 (+site audit requested by the site owner)" } });
}

const pick = (html: string, re: RegExp) => html.match(re)?.[1]?.trim() ?? "";

/** Fetches one public page server-side and checks the on-page signals search engines and AI assistants rely on. */
export async function runAudit(raw: string): Promise<AuditResult> {
  try {
    const ctx = await requirePermission("intel.write");
    if (!(await rateLimit(`audit:${ctx.user.id}`, 20, 3600))) return { error: "Audit limit reached. Try again later." };
    const url = new URL(/^https?:\/\//.test(raw) ? raw : `https://${raw}`);
    const t = Date.now();
    const res = await safeFetch(url);
    const ms = Date.now() - t;
    const html = (await res.text()).slice(0, 2_000_000);
    const origin = new URL(res.url || url).origin;
    const [robots, llms, sitemap] = await Promise.all(["/robots.txt", "/llms.txt", "/sitemap.xml"].map(async (p) => {
      try {
        const r = await safeFetch(new URL(p, origin));
        return r.ok ? await r.text() : null;
      } catch {
        return null;
      }
    }));
    const title = pick(html, /<title[^>]*>([^<]*)<\/title>/i);
    const desc = pick(html, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) || pick(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    const h1s = html.match(/<h1[\s>]/gi)?.length ?? 0;
    const canonical = /<link[^>]+rel=["']canonical["']/i.test(html);
    const noindex = /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html);
    const og = /<meta[^>]+property=["']og:title["']/i.test(html) && /<meta[^>]+property=["']og:image["']/i.test(html);
    const ld = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
    const types = ld.flatMap((s) => [...s.matchAll(/"@type"\s*:\s*"([^"]+)"/g)].map((m) => m[1]));
    const has = (t: string) => types.some((x) => x.toLowerCase() === t.toLowerCase());
    const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
    const noAlt = imgs.filter((i) => !/\salt=["'][^"']+["']/i.test(i)).length;
    const lang = /<html[^>]+lang=/i.test(html);
    const viewport = /<meta[^>]+name=["']viewport["']/i.test(html);
    const blocksAi = robots ? /user-agent:\s*(gptbot|oai-searchbot|perplexitybot|claudebot|google-extended)[\s\S]*?disallow:\s*\/\s*$/im.test(robots) : false;
    const faq = has("FAQPage") || /<(details|summary)\b/i.test(html) || /frequently asked/i.test(html);
    const checks: Check[] = [
      { key: "status", label: "Page responds", status: res.ok ? "pass" : "fail", detail: `HTTP ${res.status} in ${ms} ms` },
      { key: "https", label: "HTTPS", status: origin.startsWith("https") ? "pass" : "fail", detail: origin },
      { key: "title", label: "Title tag", status: !title ? "fail" : title.length > 65 || title.length < 20 ? "warn" : "pass", detail: title ? `${title} (${title.length} chars)` : "Missing", fix: "Use 20 to 65 characters naming the service and the brand." },
      { key: "desc", label: "Meta description", status: !desc ? "fail" : desc.length > 165 || desc.length < 70 ? "warn" : "pass", detail: desc ? `${desc.length} chars` : "Missing", fix: "Write a 70 to 160 character summary that answers what you do and for whom." },
      { key: "h1", label: "Single H1", status: h1s === 1 ? "pass" : h1s ? "warn" : "fail", detail: `${h1s} H1 tag(s)` },
      { key: "canonical", label: "Canonical URL", status: canonical ? "pass" : "warn", detail: canonical ? "Present" : "Missing" },
      { key: "index", label: "Indexable", status: noindex ? "fail" : "pass", detail: noindex ? "Page has noindex" : "No noindex found" },
      { key: "org", label: "Organization schema", status: has("Organization") || has("LocalBusiness") || has("ProfessionalService") ? "pass" : "fail", detail: types.length ? `Found: ${[...new Set(types)].join(", ")}` : "No JSON-LD found", fix: "Add Organization JSON-LD with name, url, logo, contactPoint and sameAs links to verified profiles. Brand Profile generates it." },
      { key: "faq", label: "Question-and-answer content", status: faq ? "pass" : "warn", detail: faq ? "FAQ content found" : "No FAQ section found", fix: "Answer real buyer questions in plain sentences; AI assistants quote direct answers." },
      { key: "og", label: "Social preview (Open Graph)", status: og ? "pass" : "warn", detail: og ? "og:title and og:image present" : "Incomplete" },
      { key: "alt", label: "Image alt text", status: noAlt === 0 ? "pass" : noAlt <= 3 ? "warn" : "fail", detail: `${imgs.length} images, ${noAlt} without alt` },
      { key: "lang", label: "Language and viewport", status: lang && viewport ? "pass" : "warn", detail: `${lang ? "lang set" : "no lang"}, ${viewport ? "viewport set" : "no viewport"}` },
      { key: "robots", label: "robots.txt", status: robots == null ? "warn" : blocksAi ? "warn" : "pass", detail: robots == null ? "Not found" : blocksAi ? "Blocks at least one AI crawler" : "Found, AI crawlers not blocked", fix: "Decide deliberately whether GPTBot, OAI-SearchBot, PerplexityBot and Google-Extended may crawl." },
      { key: "sitemap", label: "sitemap.xml", status: sitemap ? "pass" : "warn", detail: sitemap ? "Found" : "Not found at /sitemap.xml" },
      { key: "llms", label: "llms.txt", status: llms ? "pass" : "warn", detail: llms ? "Found" : "Not found (optional, emerging convention)", fix: "Optional: a short /llms.txt summarising key pages. No search engine guarantees it is used." },
      { key: "speed", label: "Server response time", status: ms < 800 ? "pass" : ms < 2000 ? "warn" : "fail", detail: `${ms} ms (single request from this server, not a lab test)` },
    ];
    const score = Math.round((checks.reduce((a, c) => a + (c.status === "pass" ? 1 : c.status === "warn" ? 0.5 : 0), 0) / checks.length) * 100);
    return { url: res.url || url.toString(), status: res.status, ms, checks, score };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Audit failed." };
  }
}
