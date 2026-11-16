import { connection } from "next/server";

import { AnalyticsPanel } from "@/app/analytics/_block/analyticsPanel";

export default async function AnalyticsPage() {
  // 日期依每次進入頁面時的台北日期計算，避免固定在建置當天。
  await connection();
  return (
    <main className="flex min-h-0 min-w-0 flex-col items-stretch p-0">
      <AnalyticsPanel asOf={new Date().toISOString()} />
    </main>
  );
}
