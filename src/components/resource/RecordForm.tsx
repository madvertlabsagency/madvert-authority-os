"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveRecord } from "@/app/actions/resource";
import type { Field } from "@/lib/resources";
import { useToast } from "../client";

export type Row = Record<string, unknown> & { id: string };

const toInput = (f: Field, v: unknown): string | boolean => {
  if (f.type === "bool") return !!v;
  if (v == null) return "";
  if (f.type === "date") return String(v).slice(0, 10);
  if (f.type === "tags" && Array.isArray(v)) return v.join(", ");
  return String(v);
};

export function RecordForm({ resource, fields, record, onDone, submitLabel }: { resource: string; fields: Field[]; record?: Row | null; onDone?: (id: string) => void; submitLabel?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [values, setValues] = useState<Record<string, string | boolean>>(() => Object.fromEntries(fields.filter((f) => !f.readonly).map((f) => [f.key, toInput(f, record?.[f.key] ?? (f.type === "select" && f.required ? f.options?.[0]?.value : undefined))])));
  const [error, setError] = useState<string>();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    start(async () => {
      const res = await saveRecord(resource, record?.id ?? null, values);
      if (res.error) {
        setError(res.error);
        toast("error", res.error);
      } else {
        toast("ok", record ? "Saved" : "Created");
        router.refresh();
        onDone?.(res.id!);
      }
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
      {fields
        .filter((f) => !f.readonly)
        .map((f) => {
          const id = `f-${f.key}`;
          const v = values[f.key];
          const set = (nv: string | boolean) => setValues((s) => ({ ...s, [f.key]: nv }));
          return (
            <div key={f.key} className={f.full || f.type === "textarea" ? "sm:col-span-2" : ""}>
              {f.type === "bool" ? (
                <label className="flex cursor-pointer items-center gap-2.5 pt-6 text-[0.88rem]">
                  <input id={id} type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} className="h-4 w-4 accent-[#00b4ff]" />
                  {f.label}
                </label>
              ) : (
                <>
                  <label htmlFor={id} className="label">
                    {f.label}
                    {f.required ? <span className="text-red"> *</span> : null}
                  </label>
                  {f.type === "textarea" ? (
                    <textarea id={id} className="input min-h-[110px]" value={String(v)} onChange={(e) => set(e.target.value)} required={f.required} />
                  ) : f.type === "select" ? (
                    <select id={id} className="input" value={String(v)} onChange={(e) => set(e.target.value)}>
                      {!f.required ? <option value="">-</option> : null}
                      {f.options?.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  ) : f.type === "rating" ? (
                    <select id={id} className="input" value={String(v)} onChange={(e) => set(e.target.value)}>
                      <option value="">No rating</option>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} star{n > 1 ? "s" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={id}
                      className="input"
                      type={f.type === "date" ? "date" : f.type === "number" ? "number" : f.type === "email" ? "email" : f.type === "url" ? "url" : "text"}
                      value={String(v)}
                      onChange={(e) => set(e.target.value)}
                      placeholder={f.type === "tags" ? "comma, separated" : f.type === "url" ? "https://" : undefined}
                      required={f.required}
                    />
                  )}
                  {f.hint ? <p className="mt-1 text-[0.74rem] text-faint">{f.hint}</p> : null}
                </>
              )}
            </div>
          );
        })}
      {error ? <p className="rounded-lg border border-red/30 bg-red/10 px-3 py-2 text-[0.82rem] text-red sm:col-span-2">{error}</p> : null}
      <div className="flex justify-end gap-2 sm:col-span-2">
        <button className="btn-primary" disabled={pending}>
          {pending ? "Saving…" : (submitLabel ?? (record ? "Save changes" : "Create"))}
        </button>
      </div>
    </form>
  );
}
