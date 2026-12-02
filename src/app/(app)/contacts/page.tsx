import { ResourcePage, type SP } from "@/components/resource/ResourcePage";
import { StatusBadge } from "@/components/ui";
import { stageLabel } from "@/lib/defaults";

export const metadata = { title: "Contacts" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return (
    <ResourcePage
      resource="contacts"
      searchParams={searchParams}
      eyebrow="Customer Management"
      columns={["firstName", "lastName", "email", "whatsapp", "status", "reviewStatus", "nextFollowUpAt", "tags"]}
      cells={(rows) => Object.fromEntries(rows.map((r) => [r.id, { reviewStatus: <StatusBadge value={String(r.reviewStatus)} label={stageLabel(String(r.reviewStatus))} />, status: <StatusBadge value={String(r.status)} /> }]))}
    />
  );
}
