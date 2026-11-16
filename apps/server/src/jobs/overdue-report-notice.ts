import cron, { type ScheduledTask } from "node-cron";

import { notifyOverdueReports } from "@/modules/errorReports/errorReports.service.js";

/** 每分鐘檢查一次（architecture.md「逾時未接單排程」）。 */
const EVERY_MINUTE = "* * * * *";

let task: ScheduledTask | undefined;

/**
 * 註冊逾時未接單排程；業務步驟在 errorReports 模組。
 * 上一次檢查尚未結束時跳過本次（noOverlap），重複發送另由 overdue_status 條件式更新防止。
 */
export function startOverdueReportNoticeJob(): void {
  if (task) return;
  task = cron.schedule(
    EVERY_MINUTE,
    async () => {
      try {
        await notifyOverdueReports();
      } catch (error) {
        console.error(
          `逾時未接單排程執行失敗：${error instanceof Error ? error.message : "未知錯誤"}`,
        );
      }
    },
    { name: "overdue-report-notice", noOverlap: true },
  );
}

/** 停止排程；Server 關閉時呼叫。 */
export async function stopOverdueReportNoticeJob(): Promise<void> {
  const current = task;
  task = undefined;
  await current?.stop();
}
