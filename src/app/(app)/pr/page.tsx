import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "Digital PR" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="pr" searchParams={searchParams} eyebrow="Brand Authority" />;
}
