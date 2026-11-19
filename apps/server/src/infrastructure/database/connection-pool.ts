import { createPool, type Pool, type PoolConnection } from "mariadb";

async function verifyConnection(connection: PoolConnection): Promise<void> {
  const rows: unknown = await connection.query({
    sql: "SELECT @@session.time_zone AS sessionTimeZone",
    rowsAsArray: true,
  });
  const first: unknown = Array.isArray(rows) ? rows[0] : null;
  if (!Array.isArray(first) || first[0] !== "+08:00") {
    throw new Error("MySQL 應用連線的 session 時區必須是 +08:00");
  }
}

export function createConnectionPool(
  databaseUrl: string,
  nodeEnv: string,
): Pool {
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    throw new Error("DATABASE_URL 格式錯誤");
  }
  if (
    url.protocol !== "mysql:" ||
    !url.username ||
    !url.password ||
    !url.pathname.slice(1) ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "DATABASE_URL 必須是 mysql:// 應用連線；尚未支援 URL 額外參數",
    );
  }
  const user = decodeURIComponent(url.username);
  if (["root", "project_migrator"].includes(user.toLowerCase())) {
    throw new Error("Server 必須使用應用帳號");
  }
  const pool = createPool({
    host: url.hostname,
    port: Number(url.port || 3306),
    user,
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    // 與 PrismaMariaDb 自行建立連線池時的行為一致。
    prepareCacheLength: 0,
    ...(nodeEnv === "development"
      ? {
          connectionLimit: 5,
          minimumIdle: 1,
          connectTimeout: 3000,
          acquireTimeout: 5000,
          idleTimeout: 60,
        }
      : {}),
  });
  const acquire = pool.getConnection.bind(pool);
  async function getConnection(): Promise<PoolConnection> {
    const connection = await acquire();
    try {
      await verifyConnection(connection);
      return connection;
    } catch (error) {
      await connection.release();
      throw error;
    }
  }

  // 保留 Driver 的完整 Pool 介面；查詢與交易取得連線時都先檢查同一條 session。
  return new Proxy(pool, {
    get(target, key) {
      if (key === "getConnection") return getConnection;
      if (key === "query" || key === "execute") {
        return async (...args: unknown[]): Promise<unknown> => {
          const connection = await getConnection();
          try {
            const execute =
              key === "query"
                ? connection.query.bind(connection)
                : connection.execute.bind(connection);
            const result: unknown = Reflect.apply(execute, undefined, args);
            return await result;
          } finally {
            await connection.release();
          }
        };
      }
      const value: unknown = Reflect.get(target, key);
      // Pool 方法需要原實例作為 this，才能存取 Driver 的私有欄位。
      return typeof value === "function"
        ? (value.bind(target) as unknown)
        : value;
    },
  });
}
