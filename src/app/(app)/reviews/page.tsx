import { PlatformBadge } from "@/components/PlatformBadge";
import { ResourcePage, type SP } from "@/components/resource/ResourcePage";
import { Stars, StatusBadge } from "@/components/ui";

export const metadata = { title: "All Reviews" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return (
    <ResourcePage
      resource="reviews"
      searchParams={searchParams}
      eyebrow="Reputation"
      cells={(rows) =>
        Object.fromEntries(
          rows.map((r) => [
            r.id,
            {
              platform: <PlatformBadge platform={String(r.platform)} />,
              rating: <Stars value={r.rating as number | null} />,
              verification: <StatusBadge value={String(r.verification)} />,
              responseStatus: <StatusBadge value={String(r.responseStatus)} />,
            },
          ]),
        )
      }
    />
  );
}
