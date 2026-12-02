"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { importCsv, removeRecords } from "@/app/actions/resource";
import type { Field } from "@/lib/resources";
import { Dialog, useConfirm, useToast } from "../client";
import { RecordForm, type Row } from "./RecordForm";

type Props = {
  resource: string;
  title: string;
  singular: string;
  fields: Field[];
  rows: Row[];
  total: number;
  page: number;
  per: number;
  sort: string;
  dir: string;
  canWrite: boolean;
  detail?: string;
  columns?: string[]; // override which field keys show
  cells?: Record<string, Record<string, React.ReactNode>>; // pre-rendered cells by row id → key
  extraActions?: React.ReactNode;
};

const fmt = (f: Field, v: unknown) => {
  if (v == null || v === "" || (Array.isArray(v) && !v.length)) return <span className="text-faint">-</span>;
  if (f.type === "bool") return v ? "Yes" : "No";
  if (f.type === "date") return new Date(String(v)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  if (f.type === "tags" && Array.isArray(v))
    return (
      <span className="flex flex-wrap gap-1">
        {v.slice(0, 3).map((t) => (
          <span key={String(t)} className="chip border-line-strong bg-elev text-muted">
            {String(t)}
          </span>
        ))}
      </span>
    );
  if (f.type === "select") return f.options?.find((o) => o.value === v)?.label ?? String(v);
  if (f.type === "url")
    return (
      <a href={String(v)} target="_blank" rel="noopener noreferrer" className="text-blue hover:underline" onClick={(e) => e.stopPropagation()}>
        {String(v).replace(/^https?:\/\/(www\.)?/, "").slice(0, 32)}
      </a>
    );
  const s = String(v);
  return f.type === "textarea" ? <span className="line-clamp-2 max-w-[420px] text-muted">{s}</span> : s;
};

export function ResourceTable(p: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const toast = useToast();
  const { confirm, node: confirmNode } = useConfirm();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Row | null | "new">(null);
  const [importing, setImporting] = useState(false);

  const cols = useMemo(() => (p.columns ? p.columns.map((k) => p.fields.find((f) => f.key === k)).filter(Boolean) : p.fields.filter((f) => f.list)) as Field[], [p.columns, p.fields]);
  const filters = p.fields.filter((f) => f.filter);

  const setParam = (k: string, v: string | null) => {
    const n = new URLSearchParams(sp.toString());
    if (v == null || v === "") n.delete(k);
    else n.set(k, v);
    if (k !== "page") n.delete("page");
    router.push(`${pathname}?${n.toString()}`);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      if ((sp.get("q") ?? "") !== q) setParam("q", q);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const pages = Math.max(1, Math.ceil(p.total / p.per));
  const allChecked = p.rows.length > 0 && p.rows.every((r) => selected.has(r.id));

  const bulkDelete = async () => {
    if (!(await confirm(`Delete ${selected.size} ${p.singular}(s)? This cannot be undone from here.`))) return;
    start(async () => {
      const res = await removeRecords(p.resource, [...selected]);
      if (res.error) toast("error", res.error);
      else {
        toast("ok", `Deleted ${selected.size}`);
        setSelected(new Set());
        router.refresh();
      }
    });
  };

  const exportHref = `/api/export/${p.resource}?${sp.toString()}`;

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Search {p.title}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-faint" />
          <input className="input !pl-9" placeholder={`Search ${p.title.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {filters.map((f) => (
          <select key={f.key} aria-label={`Filter by ${f.label}`} className="input !w-auto !py-1.5 text-[0.8rem]" value={sp.get(f.key) ?? ""} onChange={(e) => setParam(f.key, e.target.value)}>
            <option value="">{f.label}: all</option>
            {f.type === "bool" ? (
              <>
                <option value="true">{f.label}: yes</option>
                <option value="false">{f.label}: no</option>
              </>
            ) : f.type === "rating" ? (
              [5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} stars
                </option>
              ))
            ) : (
              f.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))
            )}
          </select>
        ))}
        <div className="ml-auto flex flex-wrap gap-2">
          {p.extraActions}
          <a href={exportHref} className="btn-secondary btn-sm">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
          {p.canWrite ? (
            <>
              <button className="btn-secondary btn-sm" onClick={() => setImporting(true)}>
                <Upload className="h-3.5 w-3.5" /> Import
              </button>
              <button className="btn-primary btn-sm" onClick={() => setEditing("new")}>
                <Plus className="h-3.5 w-3.5" /> Add {p.singular}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {selected.size > 0 && p.canWrite ? (
        <div className="flex items-center gap-3 border-b border-line bg-blue/8 px-4 py-2 text-[0.82rem]">
          <span className="font-semibold">{selected.size} selected</span>
          <button className="btn-danger btn-sm" onClick={bulkDelete} disabled={pending}>
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
          <button className="btn-ghost btn-sm" onClick={() => setSelected(new Set())}>
            Clear
          </button>
        </div>
      ) : null}

      <div className={`overflow-x-auto ${pending ? "opacity-60" : ""}`}>
        <table className="table">
          <thead>
            <tr>
              {p.canWrite ? (
                <th className="w-10">
                  <input type="checkbox" aria-label="Select all" className="accent-[#00b4ff]" checked={allChecked} onChange={(e) => setSelected(e.target.checked ? new Set(p.rows.map((r) => r.id)) : new Set())} />
                </th>
              ) : null}
              {cols.map((c) => (
                <th key={c.key}>
                  <button className="inline-flex items-center gap-1 uppercase hover:text-fg" onClick={() => (p.sort === c.key ? setParam("dir", p.dir === "asc" ? "desc" : "asc") : (setParam("sort", c.key), undefined))}>
                    {c.label}
                    {p.sort === c.key ? p.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : null}
                  </button>
                </th>
              ))}
              <th className="w-24 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {p.rows.length === 0 ? (
              <tr>
                <td colSpan={cols.length + 2} className="py-14 text-center text-muted">
                  No {p.title.toLowerCase()} match. {p.canWrite ? "Add one, or import a CSV." : ""}
                </td>
              </tr>
            ) : (
              p.rows.map((r) => (
                <tr key={r.id} className={p.detail ? "cursor-pointer" : ""} onClick={() => p.detail && router.push(`${p.detail}/${r.id}`)}>
                  {p.canWrite ? (
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label="Select row"
                        className="accent-[#00b4ff]"
                        checked={selected.has(r.id)}
                        onChange={(e) => {
                          const n = new Set(selected);
                          if (e.target.checked) n.add(r.id);
                          else n.delete(r.id);
                          setSelected(n);
                        }}
                      />
                    </td>
                  ) : null}
                  {cols.map((c, i) => (
                    <td key={c.key} className={i === 0 ? "font-semibold text-fg" : ""}>
                      <span className="flex items-center gap-2">
                        {p.cells?.[r.id]?.[c.key] ?? fmt(c, r[c.key])}
                        {i === 0 && r.isDemo ? <span className="chip border-violet/30 bg-violet/10 text-[#a593ff]">Demo</span> : null}
                      </span>
                    </td>
                  ))}
                  <td className="text-right" onClick={(e) => e.stopPropagation()}>
                    {p.detail ? (
                      <Link href={`${p.detail}/${r.id}`} className="btn-ghost btn-sm">
                        Open
                      </Link>
                    ) : null}
                    {p.canWrite ? (
                      <button className="btn-ghost btn-sm" onClick={() => setEditing(r)} aria-label={`Edit ${p.singular}`}>
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[0.8rem] text-muted">
        <span>
          {p.total === 0 ? 0 : (p.page - 1) * p.per + 1}–{Math.min(p.page * p.per, p.total)} of {p.total}
        </span>
        <div className="flex items-center gap-1">
          <button className="btn-ghost btn-sm" disabled={p.page <= 1} onClick={() => setParam("page", String(p.page - 1))} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span>
            Page {p.page} of {pages}
          </span>
          <button className="btn-ghost btn-sm" disabled={p.page >= pages} onClick={() => setParam("page", String(p.page + 1))} aria-label="Next page">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? `Add ${p.singular}` : `Edit ${p.singular}`} wide>
        {editing !== null ? <RecordForm resource={p.resource} fields={p.fields} record={editing === "new" ? null : editing} onDone={() => setEditing(null)} /> : null}
      </Dialog>
      <ImportDialog open={importing} onClose={() => setImporting(false)} resource={p.resource} fields={p.fields} title={p.title} />
      {confirmNode}
    </div>
  );
}

function ImportDialog({ open, onClose, resource, fields, title }: { open: boolean; onClose: () => void; resource: string; fields: Field[]; title: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ created?: number; failed?: { row: number; error: string }[] } | null>(null);
  const template = fields.filter((f) => !f.readonly).map((f) => f.key).join(",");
  return (
    <Dialog open={open} onClose={onClose} title={`Import ${title} from CSV`} wide>
      <p className="mb-3 text-[0.85rem] text-muted">The first row must contain column names. Use the field names or labels below. Rows that fail validation are skipped and listed.</p>
      <pre className="mb-4 overflow-x-auto rounded-lg border border-line bg-bg-2 p-3 text-[0.75rem] text-muted">{template}</pre>
      <input
        type="file"
        accept=".csv,text/csv"
        className="input"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          if (file.size > 5_000_000) return toast("error", "CSV must be under 5 MB.");
          start(async () => {
            const res = await importCsv(resource, await file.text());
            if (res.error) toast("error", res.error);
            else {
              setResult(res);
              toast("ok", `Imported ${res.created} record(s)`);
              router.refresh();
            }
          });
        }}
      />
      {pending ? <p className="mt-3 text-[0.85rem] text-muted">Importing…</p> : null}
      {result ? (
        <div className="mt-4 text-[0.85rem]">
          <p className="text-emerald">{result.created} created</p>
          {result.failed?.length ? (
            <ul className="mt-2 max-h-48 overflow-y-auto text-red">
              {result.failed.map((f) => (
                <li key={f.row}>
                  Row {f.row}: {f.error}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
