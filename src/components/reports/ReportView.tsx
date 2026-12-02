import type { ReportData } from "@/lib/server/reports";

/** Print-friendly report body (light, works on screen and paper). */
export function ReportView({ r, workspace, createdBy, createdAt }: { r: ReportData; workspace: string; createdBy: string; createdAt: string }) {
  return (
    <article className="report mx-auto max-w-[900px] rounded-2xl bg-white p-8 text-[#0b1020] shadow-xl print:shadow-none sm:p-12">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-light.png" alt="MADVERT LABS" className="h-auto w-[170px]" />
        <div className="text-right text-[0.8rem] text-slate-500"><p>{workspace}</p><p>Generated {createdAt} by {createdBy}</p></div>
      </header>
      <h1 className="mt-6 text-[1.9rem] leading-tight font-extrabold">{r.title}</h1>
      <p className="text-slate-500">{r.period}</p>
      {r.demo ? <p className="mt-3 rounded-lg bg-amber-100 px-3 py-2 text-[0.85rem] font-semibold text-amber-800">Contains sample (demo) data. Not real results.</p> : null}
      {r.summary.length ? <section className="mt-6"><h2 className="mb-2 text-[0.75rem] font-bold tracking-[0.12em] text-[#00a0e6] uppercase">Summary</h2><ul className="list-disc space-y-1 pl-5 text-[0.95rem]">{r.summary.map((s) => <li key={s}>{s}</li>)}</ul></section> : null}
      {r.kpis.length ? <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{r.kpis.map((k) => <div key={k.label} className="rounded-xl border border-slate-200 p-3"><p className="text-[0.68rem] font-semibold tracking-wide text-slate-500 uppercase">{k.label}</p><p className="mt-1 text-[1.35rem] font-extrabold">{k.value}</p></div>)}</section> : null}
      {r.tables.map((t) => (
        <section key={t.title} className="mt-8 break-inside-avoid">
          <h2 className="mb-2 text-[0.75rem] font-bold tracking-[0.12em] text-[#00a0e6] uppercase">{t.title}</h2>
          {t.rows.length ? (
            <div className="overflow-x-auto"><table className="w-full text-left text-[0.85rem]"><thead><tr>{t.columns.map((c) => <th key={c} className="border-b border-slate-300 py-2 pr-3 font-semibold capitalize">{c}</th>)}</tr></thead><tbody>{t.rows.map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j} className="border-b border-slate-100 py-1.5 pr-3">{c}</td>)}</tr>)}</tbody></table></div>
          ) : <p className="text-[0.85rem] text-slate-500">No records in this period.</p>}
        </section>
      ))}
      <footer className="mt-10 grid gap-6 border-t border-slate-200 pt-6 text-[0.8rem] text-slate-600 sm:grid-cols-2">
        <div><p className="mb-1 font-bold text-[#0b1020]">Data sources</p><ul className="list-disc pl-4">{r.sources.map((s) => <li key={s}>{s}</li>)}</ul></div>
        <div><p className="mb-1 font-bold text-[#0b1020]">Limitations</p><ul className="list-disc pl-4">{r.limitations.map((s) => <li key={s}>{s}</li>)}</ul></div>
      </footer>
      <p className="mt-6 text-center text-[0.72rem] text-slate-400">MADVERT LABS · team@madvertlabs.com · madvertlabs.com</p>
    </article>
  );
}
