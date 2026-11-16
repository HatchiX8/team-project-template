import type { Server } from "node:http";

import { loadServerEnvironment } from "@/config/environment.js";
import { loadRedisEnvironment } from "@/config/redis.js";

const { port } = loadServerEnvironment();
loadRedisEnvironment();
const { connectDatabase, disconnectDatabase } =
  await import("@/infrastructure/database/client.js");
const { connectRedis, disconnectRedis } =
  await import("@/infrastructure/redis/client.js");
let server: Server | undefined;
let stopJobs: (() => Promise<void>) | undefined;
let shuttingDown = false;
let startupWork: Promise<void> | undefined;

async function shutdown(exitCode: number): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  const expiresAt = Date.now() + 10_000;
  const deadline = setTimeout(() => {
    console.error("Server 關閉超過 10 秒，資源尚未完整釋放");
    server?.closeAllConnections();
    process.exit(1);
  }, 10_000);
  try {
    const currentServer = server;
    let cleanupFailed = false;
    try {
      if (currentServer?.listening) {
        await new Promise<void>((resolve, reject) => {
          currentServer.close((error) => (error ? reject(error) : resolve()));
        });
      }
    } finally {
      // 啟動中的工作先收尾，避免關閉後仍完成另一組連線。
      await startupWork?.catch(() => undefined);
      // 先停止排程，避免斷線後仍觸發資料庫查詢。
      await stopJobs?.().catch(() => undefined);
      const results = await Promise.allSettled([
        disconnectRedis(Math.max(0, expiresAt - Date.now())),
        disconnectDatabase(),
      ]);
      cleanupFailed = results.some((result) => result.status === "rejected");
    }
    if (cleanupFailed) throw new Error("Server 資源釋放失敗");
    clearTimeout(deadline);
    process.exit(exitCode);
  } catch {
    console.error("Server 關閉失敗，資源尚未完整釋放");
    clearTimeout(deadline);
    process.exit(1);
  }
}

process.once("SIGINT", () => {
  void shutdown(0);
});
process.once("SIGTERM", () => {
  void shutdown(0);
});

try {
  startupWork = (async () => {
    await connectDatabase();
    if (!shuttingDown) await connectRedis();
  })();
  await startupWork;
  if (!shuttingDown) {
    // MySQL 與 Redis 驗證完成後，才載入 App 與監聽 HTTP。
    const { createApp } = await import("@/app.js");
    const { startOverdueReportNoticeJob, stopOverdueReportNoticeJob } =
      await import("@/jobs/overdue-report-notice.js");
    if (!shuttingDown) {
      server = createApp().listen(port, () => {
        console.log(`Server listening on http://localhost:${port}`);
        if (
          !shuttingDown &&
          process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim() &&
          process.env.LINE_LIFF_ID?.trim()
        ) {
          startOverdueReportNoticeJob();
          stopJobs = stopOverdueReportNoticeJob;
        }
      });
      server.on("error", () => {
        console.error("HTTP Server 啟動或監聽失敗");
        void shutdown(1);
      });
    }
  }
} catch {
  console.error("Server 啟動失敗；請檢查環境、MySQL 與 Redis 連線設定");
  await shutdown(1);
}
