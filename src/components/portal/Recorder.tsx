"use client";

import { useEffect, useRef, useState } from "react";
import { Circle, RotateCcw, Square, Upload } from "lucide-react";

/** Records video or audio in the browser (MediaRecorder), or accepts an uploaded file. */
export function Recorder({ kind, onReady, theme }: { kind: "video" | "audio"; onReady: (file: File | null) => void; theme: { btn: string; soft: string } }) {
  const [state, setState] = useState<"idle" | "recording" | "done">("idle");
  const [error, setError] = useState<string>();
  const [url, setUrl] = useState<string>();
  const [secs, setSecs] = useState(0);
  const live = useRef<HTMLVideoElement>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const LIMIT = kind === "video" ? 180 : 300;

  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
    },
    [],
  );

  const start = async () => {
    setError(undefined);
    try {
      const s = await navigator.mediaDevices.getUserMedia(kind === "video" ? { video: { width: 1280, height: 720, facingMode: "user" }, audio: true } : { audio: true });
      stream.current = s;
      if (live.current && kind === "video") {
        live.current.srcObject = s;
        await live.current.play().catch(() => {});
      }
      const mime = kind === "video" ? (MediaRecorder.isTypeSupported("video/webm") ? "video/webm" : "video/mp4") : MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const r = new MediaRecorder(s, { mimeType: mime });
      chunks.current = [];
      r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      r.onstop = () => {
        const blob = new Blob(chunks.current, { type: mime });
        const file = new File([blob], `testimonial.${mime.includes("mp4") ? (kind === "video" ? "mp4" : "m4a") : kind === "video" ? "webm" : "weba"}`, { type: mime });
        setUrl(URL.createObjectURL(blob));
        onReady(file);
        setState("done");
        s.getTracks().forEach((t) => t.stop());
      };
      r.start(1000);
      rec.current = r;
      setSecs(0);
      timer.current = setInterval(
        () =>
          setSecs((v) => {
            if (v + 1 >= LIMIT) stop();
            return v + 1;
          }),
        1000,
      );
      setState("recording");
    } catch {
      setError(`We could not access your ${kind === "video" ? "camera" : "microphone"}. Check browser permissions, or upload a file instead.`);
    }
  };
  const stop = () => {
    if (rec.current?.state === "recording") rec.current.stop();
    if (timer.current) clearInterval(timer.current);
  };
  const retry = () => {
    if (url) URL.revokeObjectURL(url);
    setUrl(undefined);
    onReady(null);
    setState("idle");
  };

  return (
    <div className={`rounded-2xl p-4 ${theme.soft}`}>
      <ul className="mb-3 list-disc space-y-0.5 pl-5 text-[0.8rem] opacity-80">
        <li>Find a quiet place{kind === "video" ? " with light on your face" : ""}.</li>
        <li>Say your name and company, then answer the questions above in your own words.</li>
        <li>Up to {LIMIT / 60} minutes. You can preview and record again before sending.</li>
      </ul>
      {kind === "video" ? <video ref={live} muted playsInline className={`mb-3 aspect-video w-full rounded-xl bg-black object-cover ${state === "recording" ? "" : "hidden"}`} /> : null}
      {url ? kind === "video" ? <video src={url} controls playsInline className="mb-3 aspect-video w-full rounded-xl bg-black" /> : <audio src={url} controls className="mb-3 w-full" /> : null}
      {state === "recording" ? (
        <p className="mb-2 flex items-center gap-2 text-[0.85rem]">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" /> Recording {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {state === "idle" ? (
          <button type="button" className={theme.btn} onClick={start}>
            <Circle className="h-4 w-4 fill-current" /> Start recording
          </button>
        ) : null}
        {state === "recording" ? (
          <button type="button" className={theme.btn} onClick={stop}>
            <Square className="h-4 w-4 fill-current" /> Stop
          </button>
        ) : null}
        {state === "done" ? (
          <button type="button" className={theme.btn} onClick={retry}>
            <RotateCcw className="h-4 w-4" /> Record again
          </button>
        ) : null}
        {state !== "recording" ? (
          <label className={`${theme.btn} cursor-pointer`}>
            <Upload className="h-4 w-4" /> Upload a file
            <input
              type="file"
              accept={kind === "video" ? "video/mp4,video/webm,video/quicktime" : "audio/*"}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (url) URL.revokeObjectURL(url);
                setUrl(URL.createObjectURL(f));
                onReady(f);
                setState("done");
              }}
            />
          </label>
        ) : null}
      </div>
      {error ? <p className="mt-2 text-[0.8rem] text-red-400">{error}</p> : null}
    </div>
  );
}
