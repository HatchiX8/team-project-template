import { fileURLToPath } from "node:url";

import { config } from "dotenv";

const requiredServerVariables = [
  "DATABASE_URL",
  "REDIS_URL",
  "JWT_SECRET",
  "TZ",
] as const;

export function requireEnvironmentVariables(names: readonly string[]): void {
  const missing = names.filter((name) => !process.env[name]?.trim());
  if (missing.length > 0) {
    throw new Error(`缺少必要環境變數：${missing.join(", ")}`);
  }
}

export function loadEnvironment() {
  const nodeEnv = process.env.NODE_ENV ?? "development";
  if (!["development", "test", "production"].includes(nodeEnv)) {
    throw new Error("NODE_ENV 必須為 development、test 或 production");
  }

  // src/config 與 dist/config 均以 Server 根目錄定位，不依賴執行位置。
  const envPath = fileURLToPath(new URL(`../../.env.${nodeEnv}`, import.meta.url));
  const result = config({ path: envPath, override: false, quiet: true });
  if (result.error && (result.error as NodeJS.ErrnoException).code !== "ENOENT") {
    throw new Error("無法讀取 Server 環境檔");
  }

  process.env.NODE_ENV = nodeEnv;
  process.env.TZ ??= "Asia/Taipei";
  process.env.PORT ??= nodeEnv === "development" ? "9995" : "3001";
  process.env.UPLOAD_DIR ??= "public";
  process.env.LOG_DIR ??= "logs";
  process.env.LOG_LEVEL ??= nodeEnv === "production" ? "info" : "debug";

  return { nodeEnv };
}

export function loadServerEnvironment() {
  const { nodeEnv } = loadEnvironment();
  requireEnvironmentVariables(requiredServerVariables);
  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT 必須為 1 到 65535 的整數");
  }
  return { nodeEnv, port };
}
