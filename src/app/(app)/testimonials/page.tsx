import { ResourcePage, type SP } from "@/components/resource/ResourcePage";
import { StatusBadge } from "@/components/ui";

export const metadata = { title: "Testimonials" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="testimonials" searchParams={searchParams} eyebrow="Reputation" cells={(rows) => Object.fromEntries(rows.map((r) => [r.id, { status: <StatusBadge value={String(r.status)} />, type: <StatusBadge value="new" label={String(r.type)} /> }]))} />;
}
