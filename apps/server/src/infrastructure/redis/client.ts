import { randomInt } from "node:crypto";

import { createClient, type RedisClientType } from "redis";

import { loadRedisEnvironment } from "@/config/redis.js";
import {
  isPermanentRedisError,
  RedisError,
} from "@/infrastructure/redis/errors.js";

type RedisClient = RedisClientType;
type Connection = {
  client: RedisClient;
  verified: boolean;
  closing: boolean;
  permanentFailure: boolean;
  outageReported: boolean;
  pending: number;
  retryCount: number;
  retryTimer?: ReturnType<typeof setTimeout>;
  attempt?: Promise<void>;
};

const commandTimeout = 2_000;
const startupTimeout = 5_000;
const pendingLimit = 1_000;
let connection: Connection | undefined;
let closing: Promise<void> | undefined;

function waitWithin<T>(
  operation: Promise<T>,
  milliseconds: number,
  error: RedisError,
  onTimeout: () => void,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      // 截止呼叫端等待；不代表遠端指令未執行。
      reject(error);
      onTimeout();
    }, milliseconds);
    void operation.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (reason: unknown) => {
        clearTimeout(timer);
        reject(
          reason instanceof Error ? reason : new RedisError("REDIS_COMMAND_FAILED"),
        );
      },
    );
  });
}

function reportOutage(current: Connection): void {
  if (current.outageReported || current.closing) return;
  current.outageReported = true;
  console.error("Redis 連線不可用：REDIS_UNAVAILABLE");
}

function scheduleReconnect(current: Connection): void {
  if (
    current.closing ||
    !current.verified ||
    current.permanentFailure ||
    current.client.isReady ||
    current.retryTimer ||
    current.attempt
  ) {
    return;
  }
  const delay =
    Math.min(500 * 2 ** Math.min(current.retryCount++, 4), 5_000) +
    randomInt(251);
  current.retryTimer = setTimeout(() => {
    current.retryTimer = undefined;
    if (!current.closing && !current.permanentFailure) {
      void startAttempt(current).catch(() => {
        // startAttempt 已處理狀態與下次排程；不暴露底層錯誤。
      });
    }
  }, delay);
}

function getConnection(): Connection {
  if (closing) throw new RedisError("REDIS_UNAVAILABLE");
  if (connection) return connection;
  const { url } = loadRedisEnvironment();
  const client = createClient({
    url,
    disableOfflineQueue: true,
    commandsQueueMaxLength: pendingLimit,
    // 共用層統一排程重連，避免套件與應用程式各重試一次。
    socket: { connectTimeout: 3_000, reconnectStrategy: false },
  });
  const current: Connection = {
    client,
    verified: false,
    closing: false,
    permanentFailure: false,
    outageReported: false,
    pending: 0,
    retryCount: 0,
  };
  client.on("error", (error: unknown) => {
    if (current.closing) return;
    if (isPermanentRedisError(error)) current.permanentFailure = true;
    reportOutage(current);
    scheduleReconnect(current);
  });
  connection = current;
  return current;
}

/** 同一程序共用 Client；一般模組透過 executeRedisCommand 管理指令期限。 */
export function getRedisClient(): RedisClient {
  return getConnection().client;
}

function startAttempt(current: Connection): Promise<void> {
  if (current.attempt) return current.attempt;
  const attempt = (async () => {
    try {
      const verify = (async () => {
        await current.client.connect();
        if (current.closing) throw new RedisError("REDIS_UNAVAILABLE");
        const reply = await waitWithin(
          current.client.ping(),
          commandTimeout,
          new RedisError("REDIS_COMMAND_TIMEOUT"),
          () => current.client.destroy(),
        );
        if (reply !== "PONG") throw new RedisError("REDIS_STARTUP_FAILED");
      })();
      await waitWithin(
        verify,
        startupTimeout,
        new RedisError("REDIS_STARTUP_FAILED"),
        () => current.client.destroy(),
      );
      if (current.closing || current.permanentFailure) {
        throw new RedisError("REDIS_UNAVAILABLE");
      }
      current.verified = true;
      current.retryCount = 0;
      current.outageReported = false;
      console.info("Redis 連線驗證完成");
    } catch (error) {
      if (isPermanentRedisError(error)) current.permanentFailure = true;
      current.client.destroy();
      reportOutage(current);
      throw new RedisError("REDIS_STARTUP_FAILED");
    } finally {
      current.attempt = undefined;
      if (!current.client.isReady) scheduleReconnect(current);
    }
  })();
  current.attempt = attempt;
  return attempt;
}

/** 首次連線只驗證一次，失敗釋放資源；後續暫時斷線由共用層重連。 */
export function connectRedis(): Promise<void> {
  const current = getConnection();
  if (current.closing || current.permanentFailure) {
    return Promise.reject(new RedisError("REDIS_UNAVAILABLE"));
  }
  if (current.attempt) return current.attempt;
  if (current.verified) {
    return current.client.isReady
      ? Promise.resolve()
      : Promise.reject(new RedisError("REDIS_UNAVAILABLE"));
  }
  return startAttempt(current);
}

/** 每次呼叫執行一個操作；逾時不重送，底層未完成前仍占待處理額度。 */
export function executeRedisCommand<T>(
  operation: (client: RedisClient) => Promise<T>,
): Promise<T> {
  const current = getConnection();
  if (
    !current.verified ||
    !current.client.isReady ||
    current.attempt ||
    current.closing ||
    current.permanentFailure
  ) {
    return Promise.reject(new RedisError("REDIS_UNAVAILABLE"));
  }
  if (current.pending >= pendingLimit) {
    return Promise.reject(new RedisError("REDIS_QUEUE_FULL"));
  }
  current.pending++;
  const abort = new AbortController();
  const command = Promise.resolve()
    .then(() => operation(current.client.withAbortSignal(abort.signal)))
    .catch(() => {
      throw new RedisError("REDIS_COMMAND_FAILED");
    })
    .finally(() => {
      current.pending--;
    });
  return waitWithin(
    command,
    commandTimeout,
    new RedisError("REDIS_COMMAND_TIMEOUT"),
    () => abort.abort(),
  );
}

/** HTTP 收尾後呼叫；可傳入 Server 關閉總期限剩餘的毫秒數。 */
export function disconnectRedis(remainingMilliseconds = 2_000): Promise<void> {
  if (closing) return closing;
  const current = connection;
  if (!current) return Promise.resolve();
  current.closing = true;
  clearTimeout(current.retryTimer);
  current.retryTimer = undefined;
  closing = (async () => {
    try {
      const cleanup = (async () => {
        try {
          if (current.client.isReady) await current.client.close();
        } finally {
          current.client.destroy();
        }
        // 連線嘗試本身的收尾亦受同一關閉期限限制。
        await current.attempt?.catch(() => undefined);
      })();
      await waitWithin(
        cleanup,
        Math.max(0, Math.min(2_000, remainingMilliseconds)),
        new RedisError("REDIS_CLOSE_FAILED"),
        () => current.client.destroy(),
      );
    } catch {
      throw new RedisError("REDIS_CLOSE_FAILED");
    } finally {
      current.client.destroy();
      if (connection === current) connection = undefined;
    }
  })().finally(() => {
    closing = undefined;
  });
  return closing;
}
