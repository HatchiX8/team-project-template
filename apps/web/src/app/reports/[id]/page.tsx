import ReportDetail from "@/app/reports/[id]/_block/reportDetail";

type ReportDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReportDetailPage({ params }: ReportDetailPageProps) {
  const { id } = await params;

  return (
    <main className="flex min-h-0 flex-col items-stretch gap-5 p-0">
      <ReportDetail reportId={id} />
    </main>
  );
}
