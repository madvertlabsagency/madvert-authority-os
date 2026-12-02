import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "Feedback" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="feedback" searchParams={searchParams} eyebrow="Reputation" />;
}
