import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "Segments" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="segments" searchParams={searchParams} eyebrow="Customer Management" />;
}
