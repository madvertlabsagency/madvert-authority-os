import type { ReactNode } from "react";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { getResource, listRecords } from "@/lib/server/resource-engine";
import { PageHeader } from "../ui";
import type { Row } from "./RecordForm";
import { ResourceTable } from "./ResourceTable";

export type SP = Promise<Record<string, string | string[] | undefined>>;

/** JSON-safe copy of Prisma rows (Dates, Decimals) for client components. */
export function plain<T>(rows: T): T {
  return JSON.parse(JSON.stringify(rows, (_k, v) => (typeof v === "bigint" ? Number(v) : v)));
}

export async function ResourcePage({
  resource,
  searchParams,
  eyebrow,
  actions,
  above,
  columns,
  cells,
}: {
  resource: string;
  searchParams: SP;
  eyebrow?: string;
  actions?: ReactNode;
  above?: ReactNode;
  columns?: string[];
  cells?: (rows: Row[]) => Record<string, Record<string, ReactNode>>;
}) {
  const ctx = await getCtx();
  const r = getResource(resource);
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const filters: Record<string, string> = {};
  for (const f of r.fields) if (f.filter && s(f.key)) filters[f.key] = s(f.key)!;
  const data = await listRecords(r, ctx, { q: s("q"), sort: s("sort"), dir: s("dir"), page: Number(s("page") ?? 1), filters });
  const rows = plain(data.rows) as Row[];
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={r.title} description={r.description} actions={actions} />
      {above}
      <ResourceTable
        resource={r.key}
        title={r.title}
        singular={r.singular}
        fields={r.fields}
        rows={rows}
        total={data.total}
        page={data.page}
        per={data.per}
        sort={data.sort}
        dir={data.dir}
        canWrite={can(ctx.role, r.perm)}
        detail={r.detail}
        columns={columns}
        cells={cells?.(rows)}
      />
    </>
  );
}
