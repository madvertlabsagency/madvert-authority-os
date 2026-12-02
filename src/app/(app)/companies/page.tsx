import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "Companies" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="companies" searchParams={searchParams} eyebrow="Customer Management" />;
}
