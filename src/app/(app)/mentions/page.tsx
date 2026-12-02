import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "Mentions" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="mentions" searchParams={searchParams} eyebrow="Brand Authority" />;
}
