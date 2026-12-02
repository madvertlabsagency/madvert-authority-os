import "server-only";
import path from "node:path";
import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReportData } from "./reports";

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 9.5, fontFamily: "Helvetica", color: "#0b1020" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "1 solid #e2e8f0", paddingBottom: 14 },
  logo: { width: 130 },
  meta: { fontSize: 8, color: "#64748b", textAlign: "right" },
  title: { fontSize: 22, fontFamily: "Helvetica-Bold", marginTop: 18 },
  sub: { color: "#64748b", marginTop: 2 },
  demo: { marginTop: 10, backgroundColor: "#fef3c7", color: "#92400e", padding: 6, fontFamily: "Helvetica-Bold" },
  h: { fontSize: 8, fontFamily: "Helvetica-Bold", color: "#00a0e6", letterSpacing: 1.2, textTransform: "uppercase", marginTop: 18, marginBottom: 6 },
  kpis: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  kpi: { width: "23.8%", border: "1 solid #e2e8f0", borderRadius: 6, padding: 7 },
  kl: { fontSize: 6.5, color: "#64748b", textTransform: "uppercase" },
  kv: { fontSize: 14, fontFamily: "Helvetica-Bold", marginTop: 3 },
  tr: { flexDirection: "row", borderBottom: "0.5 solid #e2e8f0", paddingVertical: 3.5 },
  th: { fontFamily: "Helvetica-Bold", borderBottom: "1 solid #cbd5e1" },
  td: { flex: 1, paddingRight: 6 },
  foot: { position: "absolute", bottom: 22, left: 40, right: 40, fontSize: 7, color: "#94a3b8", flexDirection: "row", justifyContent: "space-between" },
});

export function ReportPdf({ r, workspace, createdBy, createdAt }: { r: ReportData; workspace: string; createdBy: string; createdAt: string }) {
  return (
    <Document title={r.title} author="MADVERT LABS">
      <Page size="A4" style={s.page}>
        <View style={s.head}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image style={s.logo} src={path.join(process.cwd(), "public/brand/logo-light.png")} />
          <View><Text style={s.meta}>{workspace}</Text><Text style={s.meta}>Generated {createdAt} by {createdBy}</Text></View>
        </View>
        <Text style={s.title}>{r.title}</Text>
        <Text style={s.sub}>{r.period}</Text>
        {r.demo ? <Text style={s.demo}>Contains sample (demo) data. Not real results.</Text> : null}
        {r.summary.length ? <><Text style={s.h}>Summary</Text>{r.summary.map((x) => <Text key={x} style={{ marginBottom: 2 }}>• {x}</Text>)}</> : null}
        {r.kpis.length ? <><Text style={s.h}>Key figures</Text><View style={s.kpis}>{r.kpis.map((k) => <View key={k.label} style={s.kpi}><Text style={s.kl}>{k.label}</Text><Text style={s.kv}>{k.value}</Text></View>)}</View></> : null}
        {r.tables.map((t) => (
          <View key={t.title} wrap>
            <Text style={s.h}>{t.title}</Text>
            <View style={[s.tr, s.th]}>{t.columns.map((c) => <Text key={c} style={s.td}>{c}</Text>)}</View>
            {t.rows.length ? t.rows.map((row, i) => <View key={i} style={s.tr} wrap={false}>{row.map((c, j) => <Text key={j} style={s.td}>{String(c)}</Text>)}</View>) : <Text style={{ color: "#64748b", marginTop: 4 }}>No records in this period.</Text>}
          </View>
        ))}
        <Text style={s.h}>Data sources</Text>
        {r.sources.map((x) => <Text key={x}>• {x}</Text>)}
        <Text style={s.h}>Limitations</Text>
        {r.limitations.map((x) => <Text key={x}>• {x}</Text>)}
        <View style={s.foot} fixed><Text>MADVERT LABS · team@madvertlabs.com</Text><Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} /></View>
      </Page>
    </Document>
  );
}
