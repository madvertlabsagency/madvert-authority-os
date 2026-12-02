import { Badge, Empty, PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { aiMetrics } from "@/lib/server/ai-metrics";

export const metadata = { title: "AI Citation Tracker" };

export default async function AiCitations() {
  const ctx = await getCtx();
  const m = await aiMetrics(ctx);
  return (
    <>
      <PageHeader eyebrow="AI SEO Intelligence" title="AI Citation Tracker" description="Sources AI answers cited when the measured prompts were asked. Getting listed, reviewed or featured on these domains is the most direct way to influence AI answers." />
      {m.topDomains.length ? (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>Domain</th><th>Times cited</th><th>Owned</th><th>Action</th></tr></thead>
            <tbody>
              {m.topDomains.map((d) => (
                <tr key={d.domain}><td className="font-semibold">{d.domain}</td><td className="num">{d.count}</td><td>{d.owned ? <Badge tone="green">Yours</Badge> : <Badge>Third party</Badge>}</td><td className="text-[0.8rem] text-muted">{d.owned ? "Keep this page current and well structured." : "Check whether MADVERT LABS has a profile, review or mention here."}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No citations recorded" description="Add cited source URLs when recording a measurement, or run an API check with Perplexity, which returns citations." />
      )}
    </>
  );
}
