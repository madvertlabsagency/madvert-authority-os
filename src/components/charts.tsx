"use client";

import { useId } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const C = { blue: "#0A8FFF", cyan: "#00C6E0", violet: "#6D4DFF", green: "#22C997", amber: "#F5B942", red: "#F06575", grid: "rgba(148,163,184,0.12)", axis: "#64748b" };
export const SERIES = [C.blue, C.violet, C.cyan, C.green, C.amber, C.red, "#5b8cff", "#ff8bd0"];

const tip = {
  contentStyle: { background: "var(--card)", border: "1px solid var(--line-strong)", borderRadius: 10, fontSize: 12, color: "var(--fg)" },
  labelStyle: { color: "var(--muted)" },
  itemStyle: { color: "var(--fg)" },
  cursor: { fill: "rgba(148,163,184,0.08)" },
};
const axis = { stroke: C.axis, fontSize: 11, tickLine: false, axisLine: false } as const;

export function TrendChart({ data, x, y, y2, height = 240, label = "Reviews", label2 = "Avg rating" }: { data: Record<string, unknown>[]; x: string; y: string; y2?: string; height?: number; label?: string; label2?: string }) {
  return (
    <div style={{ height }} role="img" aria-label={`${label} trend chart`}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="g1" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={C.blue} stopOpacity={0.45} />
              <stop offset="100%" stopColor={C.blue} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey={x} {...axis} />
          <YAxis yAxisId="l" allowDecimals={false} {...axis} />
          {y2 ? <YAxis yAxisId="r" orientation="right" domain={[0, 5]} {...axis} /> : null}
          <Tooltip {...tip} />
          <Area yAxisId="l" type="monotone" dataKey={y} name={label} stroke={C.blue} strokeWidth={2.2} fill="url(#g1)" />
          {y2 ? <Area yAxisId="r" type="monotone" dataKey={y2} name={label2} stroke={C.violet} strokeWidth={2} fill="transparent" connectNulls /> : null}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart({ data, x, y, height = 220, horizontal, color = C.blue, label = "Count" }: { data: Record<string, unknown>[]; x: string; y: string; height?: number; horizontal?: boolean; color?: string; label?: string }) {
  const gid = `bar${useId().replace(/:/g, "")}`;
  const brand = color === C.blue;
  return (
    <div style={{ height }} role="img" aria-label={`${label} bar chart`}>
      <ResponsiveContainer>
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 6, right: 12, left: horizontal ? 10 : -18, bottom: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1={horizontal ? "0" : "1"} x2={horizontal ? "1" : "0"} y2="0">
              <stop offset="0%" stopColor={brand ? "#0A8FFF" : color} />
              <stop offset="60%" stopColor={brand ? "#00C6FF" : color} stopOpacity={brand ? 1 : 0.85} />
              <stop offset="100%" stopColor={brand ? "#6D4DFF" : color} stopOpacity={brand ? 1 : 0.7} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={C.grid} horizontal={!horizontal} vertical={!!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" allowDecimals={false} {...axis} />
              <YAxis type="category" dataKey={x} width={110} {...axis} />
            </>
          ) : (
            <>
              <XAxis dataKey={x} {...axis} />
              <YAxis allowDecimals={false} {...axis} />
            </>
          )}
          <Tooltip {...tip} />
          <Bar dataKey={y} name={label} radius={horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={34}>
            {data.map((_, i) => (
              <Cell key={i} fill={`url(#${gid})`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data, height = 200 }: { data: { name: string; value: number }[]; height?: number }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const colors: Record<string, string> = { positive: C.green, neutral: C.amber, negative: C.red };
  return (
    <div style={{ height }} className="relative" role="img" aria-label="Distribution chart">
      <ResponsiveContainer>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={2} stroke="none">
            {data.map((d, i) => (
              <Cell key={d.name} fill={colors[d.name] ?? SERIES[i % SERIES.length]} />
            ))}
          </Pie>
          <Tooltip {...tip} />
          <Legend verticalAlign="bottom" height={24} iconType="circle" wrapperStyle={{ fontSize: 11, color: "var(--muted)" }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-x-0 top-[38%] text-center">
        <p className="num text-[1.4rem] font-extrabold text-fg">{total}</p>
      </div>
    </div>
  );
}

export function Funnel({ data }: { data: { step: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ol className="space-y-2.5" aria-label="Conversion funnel">
      {data.map((d, i) => {
        const pct = data[0].value ? Math.round((d.value / data[0].value) * 100) : 0;
        return (
          <li key={d.step}>
            <div className="mb-1 flex justify-between text-[0.78rem]">
              <span className="text-muted">{d.step}</span>
              <span className="num font-semibold text-fg">
                {d.value} <span className="text-faint">· {pct}%</span>
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-elev">
              <div className="h-full rounded-full" style={{ width: `${(d.value / max) * 100}%`, background: `linear-gradient(90deg, ${SERIES[i % 3]}, ${C.cyan})` }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function MultiLine({ data, x, keys, height = 240 }: { data: Record<string, unknown>[]; x: string; keys: string[]; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label="Comparison chart">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey={x} {...axis} />
          <YAxis {...axis} />
          <Tooltip {...tip} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {keys.map((k, i) => (
            <Line key={k} type="monotone" dataKey={k} stroke={SERIES[i % SERIES.length]} strokeWidth={2} dot={false} connectNulls />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
