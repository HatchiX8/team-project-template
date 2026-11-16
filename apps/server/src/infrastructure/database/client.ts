import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";

import {
  loadEnvironment,
  requireEnvironmentVariables,
} from "@/config/environment.js";
import { createConnectionPool } from "@/infrastructure/database/connection-pool.js";
import { createTaipeiAdapter } from "@/infrastructure/database/taipei-adapter.js";

type Database = { client: PrismaClient; close: () => Promise<void> };
let database: Database | undefined;

export function getPrismaClient(): PrismaClient {
  if (database) return database.client;
  const { nodeEnv } = loadEnvironment();
  requireEnvironmentVariables(["DATABASE_URL", "TZ"]);
  if (process.env.TZ !== "Asia/Taipei")
    throw new Error("Server TZ 必須是 Asia/Taipei");
  const pool = createConnectionPool(process.env.DATABASE_URL!, nodeEnv);
  let client: PrismaClient;
  try {
    const adapter = createTaipeiAdapter(new PrismaMariaDb(pool));
    client = new PrismaClient({ adapter, log: [] });
  } catch (error) {
    // 建構失敗時仍關閉外部連線池；錯誤不輸出連線資訊。
    void pool.end().catch(() => undefined);
    throw error;
  }
  let closing: Promise<void> | undefined;
  database = {
    client,
    close() {
      closing ??= (async () => {
        try {
          await client.$disconnect();
        } finally {
          await pool.end();
        }
      })();
      return closing;
    },
  };
  return client;
}

export async function connectDatabase(): Promise<void> {
  try {
    await getPrismaClient().$queryRaw`SELECT 1 AS ok`;
  } catch {
    try {
      await disconnectDatabase();
    } catch {
      throw new Error("資料庫啟動與資源釋放失敗；請檢查本機連線設定");
    }
    throw new Error("資料庫連線驗證失敗；請檢查應用帳號、連線與 session 時區");
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (!database) return;
  const current = database;
  await current.close();
  database = undefined;
}
