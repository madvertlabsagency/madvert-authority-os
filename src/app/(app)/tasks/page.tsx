import { ResourcePage, type SP } from "@/components/resource/ResourcePage";

export const metadata = { title: "Tasks" };

export default function Page({ searchParams }: { searchParams: SP }) {
  return <ResourcePage resource="tasks" searchParams={searchParams} eyebrow="Management" />;
}
