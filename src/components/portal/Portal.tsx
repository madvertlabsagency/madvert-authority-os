"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { ArrowUpRight, Check, Copy, Mic, PenLine, Star, Video } from "lucide-react";
import { CONSENT_SCOPES, TESTIMONIAL_PROMPTS } from "@/lib/defaults";
import { PLATFORM } from "@/lib/platforms";
import { Recorder } from "./Recorder";

export type PortalProps = {
  token?: string;
  pageId: string;
  brand: string;
  logoUrl: string | null;
  template: string;
  brandColor: string;
  accentColor: string;
  headline: string;
  subtext: string;
  firstName?: string | null;
  service?: string | null;
  askRating: boolean;
  allowWritten: boolean;
  allowVideo: boolean;
  allowAudio: boolean;
  showCopyTool: boolean;
  thankYou: string;
  platforms: { id: string; platform: string; label: string; url: string }[];
  preview?: boolean;
};

type Theme = { page: string; card: string; muted: string; input: string; btn: string; primary: string; soft: string; dark: boolean };
/** Every customer-facing template is light. Premium Gradient is the MADVERT default. */
const premium: Theme = { dark: false, page: "bg-[#f5f8ff] text-[#0a1330]", card: "bg-white/85 border border-[#e3eafb] backdrop-blur-xl shadow-[0_24px_60px_-34px_rgba(16,60,160,0.35)]", muted: "text-[#56627e]", input: "bg-white border border-[#d7e0f3] text-[#0a1330] placeholder:text-[#9aa6bf] focus:border-[#0a8fff] focus:ring-4 focus:ring-[#0a8fff]/15 transition", btn: "inline-flex items-center justify-center gap-2 rounded-xl border border-[#d7e0f3] bg-white px-4 py-2.5 text-[0.88rem] font-semibold text-[#0a1330] shadow-sm transition hover:-translate-y-0.5 hover:border-[#0a8fff]/50 hover:text-[#0a8fff]", primary: "portal-primary inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[0.95rem] font-bold text-white shadow-[0_14px_30px_-12px_rgba(10,120,255,0.7)] transition hover:-translate-y-0.5 disabled:opacity-50", soft: "bg-[#f4f7fe] border border-[#e3eafb]" };
const THEMES: Record<string, Theme> = {
  premium_gradient: premium,
  customer_testimonial: premium,
  multi_platform: premium,
  modern_dark: { ...premium, page: "bg-[#eef3fc] text-[#0a1330]", card: "bg-white/70 border border-white backdrop-blur-2xl shadow-[0_24px_60px_-34px_rgba(16,60,160,0.4)]" },
  minimal_corporate: { dark: false, page: "bg-[#f6f8fb] text-slate-900", card: "bg-white border border-slate-200 shadow-sm", muted: "text-slate-500", input: "bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400", btn: "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-[0.88rem] font-semibold hover:border-slate-400", primary: "inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-[0.95rem] font-bold text-white", soft: "bg-slate-50 border border-slate-200" },
  elegant_light: { dark: false, page: "bg-[#fbf9f6] text-[#1d1a16]", card: "bg-white border border-[#ece6dc] shadow-[0_10px_40px_-20px_rgba(80,60,20,0.25)]", muted: "text-[#6f675c]", input: "bg-[#fffdf9] border border-[#e3dccf] text-[#1d1a16] placeholder:text-[#a39a8b]", btn: "inline-flex items-center justify-center gap-2 rounded-full border border-[#e3dccf] bg-white px-4 py-2.5 text-[0.88rem] font-semibold hover:border-[#c9bfae]", primary: "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-[0.95rem] font-bold text-white", soft: "bg-[#f7f3ec] border border-[#ece6dc]" },
};

async function post(path: string, body: unknown) {
  const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong. Please try again.");
  return j;
}

export function Portal(p: PortalProps) {
  const t = THEMES[p.template] ?? THEMES.premium_gradient;
  const reduce = useReducedMotion();
  const draftKey = `review-draft:${p.token ?? p.pageId}`;
  const [rating, setRating] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [clicked, setClicked] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<"written" | "video" | "audio" | null>(null);
  const [optedOut, setOptedOut] = useState(false);
  const grad = `linear-gradient(120deg, ${p.brandColor}, #00e5ff 55%, ${p.accentColor})`;
  const ident = useMemo<Record<string, string>>(() => (p.token ? { token: p.token } : { pageId: p.pageId }) as Record<string, string>, [p.token, p.pageId]);

  useEffect(() => {
    try {
      const d = localStorage.getItem(draftKey);
      // localStorage only exists in the browser, so the saved draft is restored after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (d) setText(d);
    } catch {}
    if (!p.preview) post("/api/public/event", { ...ident, type: "portal_visit" }).catch(() => {});
  }, [draftKey, ident, p.preview]);
  useEffect(() => {
    try {
      if (text) localStorage.setItem(draftKey, text);
    } catch {}
  }, [text, draftKey]);

  const submitFeedback = async () => {
    setError(undefined);
    setBusy(true);
    try {
      if (!p.preview) await post("/api/public/feedback", { ...ident, rating, body: text, name: name || undefined, website: "" });
      setSent(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      if (!p.preview) post("/api/public/event", { ...ident, type: "copy_review" }).catch(() => {});
    } catch {
      setError("Copy did not work. Select your text and copy it manually.");
    }
  };
  const open = (pl: PortalProps["platforms"][number]) => {
    setClicked((s) => new Set(s).add(pl.id));
    if (!p.preview) post("/api/public/event", { ...ident, type: "platform_click", platform: pl.platform }).catch(() => {});
    window.open(pl.url, "_blank", "noopener,noreferrer");
  };

  const fade = (d = 0) => (reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: d, ease: [0.22, 1, 0.36, 1] as const } });
  const destinations = (
    <section className={`rounded-3xl p-5 sm:p-6 ${t.card}`} aria-labelledby="dest-title">
      <h2 id="dest-title" className="text-[1.05rem] font-bold">
        Share it publicly
      </h2>
      <p className={`mb-4 text-[0.86rem] ${t.muted}`}>Choose any platform you like. Each site has its own sign-in and review form, and some may ask for extra details.</p>
      {p.showCopyTool && text.trim().length > 10 ? (
        <div className={`mb-4 flex flex-wrap items-center gap-2 rounded-2xl p-3 ${t.soft}`}>
          <p className="flex-1 text-[0.82rem]">Your words are ready to paste on any platform.</p>
          <button type="button" className={t.btn} onClick={copy}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy My Review"}
          </button>
        </div>
      ) : null}
      <ul className="grid gap-3 sm:grid-cols-2">
        {p.platforms.map((pl) => (
          <li key={pl.id}>
            <button type="button" onClick={() => open(pl)} className={`group flex w-full items-center gap-3 rounded-2xl p-4 text-left transition hover:-translate-y-0.5 ${t.soft}`}>
              <span className="icon3d h-11 w-11 text-[1rem] font-black" style={{ "--i1": "#ffffff66", "--i2": PLATFORM[pl.platform]?.color ?? p.brandColor, "--i3": PLATFORM[pl.platform]?.color ?? p.brandColor, background: `linear-gradient(145deg, color-mix(in srgb, ${PLATFORM[pl.platform]?.color ?? p.brandColor} 65%, white), ${PLATFORM[pl.platform]?.color ?? p.brandColor})` } as CSSProperties} aria-hidden>
                {(PLATFORM[pl.platform]?.label ?? pl.label).slice(0, 1)}
              </span>
              <span className="flex-1">
                <span className="block text-[0.92rem] font-semibold">{pl.label}</span>
                <span className={`block text-[0.74rem] ${t.muted}`}>{clicked.has(pl.id) ? "Opened. Continue to another platform if you like." : "Opens in a new tab"}</span>
              </span>
              {clicked.has(pl.id) ? <Check className="h-4 w-4 text-emerald-400" /> : <ArrowUpRight className="h-4 w-4 opacity-60 transition group-hover:opacity-100" />}
            </button>
          </li>
        ))}
        {!p.platforms.length ? <li className={`text-[0.85rem] ${t.muted}`}>No public review platforms are set up yet.</li> : null}
      </ul>
    </section>
  );

  return (
    <div className={`relative min-h-dvh overflow-hidden ${t.page}`}>
      {t === premium || p.template === "modern_dark" ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="portal-orb absolute -top-40 -left-32 h-[440px] w-[440px] rounded-full opacity-30 blur-3xl sm:h-[560px] sm:w-[560px]" style={{ background: p.brandColor }} />
          <div className="portal-orb absolute top-24 -right-40 h-[400px] w-[400px] rounded-full opacity-25 blur-3xl [animation-delay:-6s] sm:h-[500px] sm:w-[500px]" style={{ background: p.accentColor }} />
          <div className="portal-orb absolute bottom-[-180px] left-1/4 h-[380px] w-[380px] rounded-full bg-cyan-300 opacity-25 blur-3xl [animation-delay:-11s]" />
          <div className="absolute inset-0 [background-image:linear-gradient(rgba(30,58,120,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(30,58,120,0.06)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:radial-gradient(ellipse_70%_50%_at_50%_0%,#000_30%,transparent_75%)]" />
        </div>
      ) : null}
      <main className="relative mx-auto w-full max-w-[720px] px-4 py-10 sm:py-14">
        <motion.header {...fade()} className="mb-8 text-center">
          {p.logoUrl || p.brand.toUpperCase() === "MADVERT LABS" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.logoUrl ?? (t.dark ? "/brand/logo-dark-descriptor.png" : "/brand/logo-light-descriptor.png")} alt={p.brand} className="mx-auto mb-6 h-auto w-[230px] max-w-[70%]" />
          ) : (
            <div className="mx-auto mb-5 inline-flex items-center gap-2.5">
              <span className="grid h-11 w-11 place-items-center rounded-2xl text-lg font-black text-[#04101f]" style={{ background: grad }}>
                {p.brand.slice(0, 1)}
              </span>
              <span className="text-[1.05rem] font-extrabold tracking-wide">{p.brand}</span>
            </div>
          )}
          {p.firstName ? <p className={`mb-2 text-[0.95rem] ${t.muted}`}>Hi {p.firstName},</p> : null}
          <h1 className="text-[2rem] leading-tight font-extrabold tracking-tight sm:text-[2.6rem]">
            {t === premium || p.template === "modern_dark" ? <span className="text-grad-anim">{p.headline}</span> : p.headline}
          </h1>
          <p className={`mx-auto mt-3 max-w-[560px] text-[1rem] ${t.muted}`}>
            {p.subtext}
            {p.service ? ` Thank you for working with us on ${p.service}.` : ""}
          </p>
        </motion.header>

        <div className="space-y-5">
          {p.template === "multi_platform" ? <motion.div {...fade(0.1)}>{destinations}</motion.div> : null}

          {p.template !== "customer_testimonial" ? (
            <motion.section {...fade(0.15)} className={`rounded-3xl p-5 sm:p-6 ${t.card}`} aria-labelledby="fb-title">
              {!sent ? (
                <>
                  <h2 id="fb-title" className="text-[1.05rem] font-bold">
                    How was your experience?
                  </h2>
                  <p className={`mb-4 text-[0.86rem] ${t.muted}`}>Write it once here. Your honest words help us improve, and you can copy them to any platform below.</p>
                  {p.askRating ? (
                    <div className="mb-4" role="radiogroup" aria-label="Optional rating">
                      <p className={`mb-1.5 text-[0.78rem] ${t.muted}`}>Rating (optional)</p>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(rating === n ? null : n)} className="rounded-lg p-1 transition hover:scale-110">
                            <Star className={`h-9 w-9 transition ${rating && n <= rating ? "fill-amber-400 text-amber-400 drop-shadow-[0_4px_8px_rgba(245,165,36,0.5)]" : t.dark ? "text-white/25" : "text-slate-300"}`} />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  {!p.firstName ? <input className={`mb-3 w-full rounded-xl px-4 py-3 text-[0.95rem] outline-none ${t.input}`} placeholder="Your name (optional)" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" /> : null}
                  <textarea className={`min-h-[150px] w-full rounded-xl px-4 py-3 text-[0.95rem] leading-relaxed outline-none ${t.input}`} placeholder="What was it like working with us? What went well, and what could be better?" value={text} onChange={(e) => setText(e.target.value)} aria-label="Your feedback" maxLength={5000} />
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
                  {error ? <p className="mt-2 text-[0.84rem] text-red-400">{error}</p> : null}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button type="button" className={t.primary} style={{ background: grad }} disabled={busy || text.trim().length < 2} onClick={submitFeedback}>
                      {busy ? "Sending…" : "Send my feedback"}
                    </button>
                    {p.showCopyTool && text.trim().length > 10 ? (
                      <button type="button" className={t.btn} onClick={copy}>
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy My Review"}
                      </button>
                    ) : null}
                  </div>
                </>
              ) : (
                <div className="py-2 text-center">
                  <motion.span initial={reduce ? false : { scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="icon3d mx-auto mb-3 h-16 w-16" style={{ "--i1": "#7cf0c4", "--i2": "#10b47f", "--i3": "#0a8fff" } as CSSProperties}>
                    <Check className="h-8 w-8" />
                  </motion.span>
                  <h2 className="text-[1.15rem] font-bold">{p.thankYou}</h2>
                  <p className={`mt-1 text-[0.88rem] ${t.muted}`}>If you would like to, you can also share your experience publicly below.</p>
                </div>
              )}
            </motion.section>
          ) : null}

          {p.template !== "multi_platform" ? <motion.div {...fade(0.25)}>{destinations}</motion.div> : null}

          {p.allowWritten || p.allowVideo || p.allowAudio ? (
            <motion.section {...fade(0.35)} className={`rounded-3xl p-5 sm:p-6 ${t.card}`} aria-labelledby="tm-title">
              <h2 id="tm-title" className="text-[1.05rem] font-bold">
                Leave a testimonial
              </h2>
              <p className={`mb-4 text-[0.86rem] ${t.muted}`}>Optional. A written note, a short video or a voice message. You choose where we may use it.</p>
              <div className="mb-4 flex flex-wrap gap-2">
                {p.allowWritten ? (
                  <button type="button" className={`${t.btn} ${tab === "written" ? "ring-2 ring-[#0a8fff]/50" : ""}`} onClick={() => setTab("written")}>
                    <PenLine className="h-4 w-4" /> Written
                  </button>
                ) : null}
                {p.allowVideo ? (
                  <button type="button" className={`${t.btn} ${tab === "video" ? "ring-2 ring-[#0a8fff]/50" : ""}`} onClick={() => setTab("video")}>
                    <Video className="h-4 w-4" /> Video
                  </button>
                ) : null}
                {p.allowAudio ? (
                  <button type="button" className={`${t.btn} ${tab === "audio" ? "ring-2 ring-[#0a8fff]/50" : ""}`} onClick={() => setTab("audio")}>
                    <Mic className="h-4 w-4" /> Audio
                  </button>
                ) : null}
              </div>
              {tab ? <TestimonialForm key={tab} type={tab} ident={ident} theme={t} grad={grad} defaultName={p.firstName ?? ""} preview={p.preview} /> : null}
            </motion.section>
          ) : null}
        </div>

        <footer className={`mt-10 space-y-2 text-center text-[0.74rem] ${t.muted}`}>
          <p>We never ask for only positive reviews. Every option above is open to everyone, whatever your rating.</p>
          <p>Your feedback is shared with {p.brand} only. Testimonials are published only where you give permission.</p>
          {p.token && !p.preview ? (
            optedOut ? (
              <p>You will not receive further review messages from {p.brand}.</p>
            ) : (
              <button
                type="button"
                className="underline"
                onClick={async () => {
                  try {
                    await post("/api/public/optout", { token: p.token });
                    setOptedOut(true);
                  } catch {}
                }}
              >
                Stop review messages
              </button>
            )
          ) : null}
        </footer>
      </main>
    </div>
  );
}

function TestimonialForm({ type, ident, theme: t, grad, defaultName, preview }: { type: "written" | "video" | "audio"; ident: Record<string, string>; theme: Theme; grad: string; defaultName: string; preview?: boolean }) {
  const [name, setName] = useState(defaultName);
  const [designation, setDesignation] = useState("");
  const [company, setCompany] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [consents, setConsents] = useState<string[]>(["website"]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const [progress, setProgress] = useState(0);

  const submit = async () => {
    setError(undefined);
    setBusy(true);
    try {
      if (preview) {
        setDone(true);
        return;
      }
      const fd = new FormData();
      Object.entries(ident).forEach(([k, v]) => fd.append(k, v));
      fd.append("type", type);
      fd.append("name", name);
      fd.append("designation", designation);
      fd.append("company", company);
      const combined = body || Object.entries(answers).filter(([, v]) => v.trim()).map(([q, v]) => `${q}\n${v}`).join("\n\n");
      fd.append("body", combined);
      fd.append("answers", JSON.stringify(answers));
      fd.append("consents", JSON.stringify(consents));
      fd.append("website", "");
      if (file) fd.append("media", file);
      await new Promise<void>((resolve, reject) => {
        const x = new XMLHttpRequest();
        x.open("POST", "/api/public/testimonial");
        x.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
        x.onload = () => {
          const j = JSON.parse(x.responseText || "{}");
          if (x.status >= 200 && x.status < 300) resolve();
          else reject(new Error(j.error || "Upload failed"));
        };
        x.onerror = () => reject(new Error("Network error. Please try again."));
        x.send(fd);
      });
      setDone(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <div className="py-4 text-center">
        <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full text-[#04101f]" style={{ background: grad }}>
          <Check className="h-6 w-6" />
        </span>
        <p className="text-[1.05rem] font-bold">Thank you for your testimonial.</p>
        <p className={`text-[0.85rem] ${t.muted}`}>Our team reviews every testimonial before it is published, and only where you allowed.</p>
      </div>
    );

  const inp = `w-full rounded-xl px-4 py-2.5 text-[0.92rem] outline-none ${t.input}`;
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <input className={inp} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
        <input className={inp} placeholder="Your title" value={designation} onChange={(e) => setDesignation(e.target.value)} aria-label="Your title" />
        <input className={inp} placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} aria-label="Company" />
      </div>
      <details className={`rounded-2xl p-3 ${t.soft}`} open={type === "written"}>
        <summary className="cursor-pointer text-[0.86rem] font-semibold">Need a starting point? Optional questions</summary>
        <div className="mt-3 space-y-3">
          {TESTIMONIAL_PROMPTS.map((q) => (
            <label key={q} className="block text-[0.84rem]">
              <span className={t.muted}>{q}</span>
              {type === "written" ? <textarea className={`${inp} mt-1 min-h-[64px]`} value={answers[q] ?? ""} onChange={(e) => setAnswers({ ...answers, [q]: e.target.value })} /> : null}
            </label>
          ))}
        </div>
      </details>
      {type === "written" ? <textarea className={`${inp} min-h-[110px]`} placeholder="Or write your testimonial freely here" value={body} onChange={(e) => setBody(e.target.value)} aria-label="Testimonial" /> : <Recorder kind={type} onReady={setFile} theme={{ btn: t.btn, soft: t.soft }} />}
      <fieldset className={`rounded-2xl p-3 ${t.soft}`}>
        <legend className="px-1 text-[0.84rem] font-semibold">Where may we use it?</legend>
        <div className="mt-1 grid gap-1.5 sm:grid-cols-2">
          {CONSENT_SCOPES.map((c) => (
            <label key={c.key} className="flex items-center gap-2 text-[0.84rem]">
              <input
                type="checkbox"
                className="h-4 w-4 accent-cyan-400"
                checked={consents.includes(c.key)}
                onChange={(e) => {
                  if (c.key === "internal_only") setConsents(e.target.checked ? ["internal_only"] : []);
                  else setConsents((s) => (e.target.checked ? [...s.filter((x) => x !== "internal_only"), c.key] : s.filter((x) => x !== c.key)));
                }}
              />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>
      {error ? <p className="text-[0.84rem] text-red-400">{error}</p> : null}
      {busy && progress ? <p className={`text-[0.8rem] ${t.muted}`}>Uploading {progress}%</p> : null}
      <button type="button" className={t.primary} style={{ background: grad }} disabled={busy} onClick={submit}>
        {busy ? "Sending…" : "Send testimonial"}
      </button>
    </div>
  );
}
