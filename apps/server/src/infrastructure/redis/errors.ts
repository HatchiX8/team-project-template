export type RedisErrorCode =
  | "REDIS_UNAVAILABLE"
  | "REDIS_COMMAND_TIMEOUT"
  | "REDIS_QUEUE_FULL"
  | "REDIS_COMMAND_FAILED"
  | "REDIS_STARTUP_FAILED"
  | "REDIS_CLOSE_FAILED";

const messages: Record<RedisErrorCode, string> = {
  REDIS_UNAVAILABLE: "Redis 尚未就緒或目前無法使用",
  REDIS_COMMAND_TIMEOUT: "Redis 指令等待逾時，無法確認執行結果",
  REDIS_QUEUE_FULL: "Redis 待處理指令已達上限",
  REDIS_COMMAND_FAILED: "Redis 指令執行失敗，請依操作用途處理",
  REDIS_STARTUP_FAILED: "Redis 啟動驗證失敗，請檢查連線與權限設定",
  REDIS_CLOSE_FAILED: "Redis 未能在期限內正常關閉",
};

// 不保存原始錯誤為 cause，避免呼叫端記錄到 URL、指令或資料內容。
export class RedisError extends Error {
  constructor(readonly code: RedisErrorCode) {
    super(messages[code]);
    this.name = "RedisError";
  }
}

export function isPermanentRedisError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (/^(WRONGPASS|NOAUTH|NOPERM)\b/.test(error.message)) return true;
  const code = "code" in error ? error.code : undefined;
  return (
    typeof code === "string" &&
    [
      "ERR_TLS_CERT_ALTNAME_INVALID",
      "CERT_HAS_EXPIRED",
      "DEPTH_ZERO_SELF_SIGNED_CERT",
      "SELF_SIGNED_CERT_IN_CHAIN",
      "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
    ].includes(code)
  );
}
