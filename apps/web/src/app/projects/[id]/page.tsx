import { LiveProjectDetail } from "@/app/projects/[id]/_block/projectDetail/live-project-detail";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <main className="flex min-h-0 flex-col items-stretch p-0">
      <LiveProjectDetail key={id} id={id} />
    </main>
  );
}
