import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "Templates" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="templates" searchParams={searchParams} eyebrow="Communication" />;
}
