import type { Server } from "node:http";

import { loadServerEnvironment } from "@/config/environment.js";

const { port } = loadServerEnvironment();
const { connectDatabase, disconnectDatabase } =
  await import("@/infrastructure/database/client.js");
let server: Server | undefined;
let shuttingDown = false;
let startupWork: Promise<void> | undefined;

async function shutdown(exitCode: number): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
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
      const results = await Promise.allSettled([disconnectDatabase()]);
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
  })();
  await startupWork;
  if (!shuttingDown) {
    // MySQL 驗證完成後，才載入 App 與監聽 HTTP。
    const { createApp } = await import("@/app.js");
    if (!shuttingDown) {
      server = createApp().listen(port, () => {
        console.log(`Server listening on http://localhost:${port}`);
      });
      server.on("error", () => {
        console.error("HTTP Server 啟動或監聽失敗");
        void shutdown(1);
      });
    }
  }
} catch {
  console.error("Server 啟動失敗；請檢查環境、MySQL 連線設定");
  await shutdown(1);
}
