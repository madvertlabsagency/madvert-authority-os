import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "Competitors" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="competitors" searchParams={searchParams} eyebrow="AI SEO Intelligence" />;
}
