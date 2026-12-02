import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "Backlinks" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="backlinks" searchParams={searchParams} eyebrow="Brand Authority" />;
}
