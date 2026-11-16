import {
  loadEnvironment,
  requireEnvironmentVariables,
} from "@/config/environment.js";

export function loadRedisEnvironment(): { url: string } {
  const { nodeEnv } = loadEnvironment();
  requireEnvironmentVariables(["REDIS_URL"]);
  const value = process.env.REDIS_URL!.trim();
  try {
    const url = new URL(value);
    const databaseText = url.pathname.slice(1);
    const database = databaseText === "" ? 0 : Number(databaseText);
    const port = url.port === "" ? 6379 : Number(url.port);
    if (
      !["redis:", "rediss:"].includes(url.protocol) ||
      !url.hostname ||
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535 ||
      (databaseText !== "" && !/^\d+$/.test(databaseText)) ||
      !Number.isSafeInteger(database) ||
      database < 0 ||
      url.search ||
      url.hash ||
      (nodeEnv === "development" && database !== 0) ||
      (nodeEnv === "test" && database !== 1)
    ) {
      throw new Error("Invalid Redis URL");
    }
    // 先驗證 percent-encoding，避免套件例外包含完整連線字串。
    decodeURIComponent(url.username);
    decodeURIComponent(url.password);
    return { url: value };
  } catch {
    throw new Error(
      "REDIS_URL 格式錯誤；請檢查協定、主機、連接埠與 DB 編號（Development 0、Test 1）",
    );
  }
}
