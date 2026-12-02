import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "AI Prompt Tracker" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="prompts" searchParams={searchParams} eyebrow="AI SEO Intelligence" />;
}
