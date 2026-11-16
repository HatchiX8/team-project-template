import {
  ColumnTypeEnum,
  type ArgType,
  type SqlDriverAdapter,
  type SqlDriverAdapterFactory,
  type SqlQuery,
  type SqlQueryable,
  type SqlResultSet,
  type Transaction,
} from "@prisma/driver-adapter-utils";

import {
  decodeDateTime,
  encodeDateTime,
  formatDateOnly,
  parseDateTime,
} from "@/infrastructure/database/dates.js";

function encodeArgument(value: unknown, type: ArgType): unknown {
  if (value === null || type.scalarType !== "datetime") return value;
  if (type.arity !== "scalar") {
    throw new Error("尚未支援日期陣列參數");
  }
  // 原生 SQL 的日期參數沒有 dbType，不能猜測 DATE 或 DATETIME。
  if (!type.dbType) {
    throw new Error("原生 SQL 日期參數請使用 sqlDateTime 或 sqlDateOnly");
  }
  const date =
    value instanceof Date
      ? value
      : typeof value === "string"
        ? parseDateTime(value)
        : null;
  if (!date) throw new Error("日期參數必須是有效的 Date");
  switch (type.dbType.toUpperCase()) {
    case "DATE":
      formatDateOnly(date);
      return new Date(date.getTime());
    case "DATETIME":
      return encodeDateTime(date);
    default:
      throw new Error("尚未支援此資料庫日期型別");
  }
}

function encodeQuery(query: SqlQuery): SqlQuery {
  if (query.args.length !== query.argTypes.length) {
    throw new Error("查詢參數與型別數量不符");
  }
  return {
    ...query,
    args: query.args.map((value, i) =>
      encodeArgument(value, query.argTypes[i]),
    ),
  };
}

function decodeResult(result: SqlResultSet): SqlResultSet {
  return {
    ...result,
    rows: result.rows.map((row) =>
      row.map((value: unknown, i) => {
        if (value === null || result.columnTypes[i] !== ColumnTypeEnum.DateTime)
          return value;
        if (typeof value !== "string")
          throw new Error("資料庫日期結果格式不符");
        return decodeDateTime(value);
      }),
    ),
  };
}

function wrapQueryable(target: SqlQueryable): SqlQueryable {
  return {
    provider: target.provider,
    adapterName: target.adapterName,
    async queryRaw(query) {
      return decodeResult(await target.queryRaw(encodeQuery(query)));
    },
    executeRaw(query) {
      return target.executeRaw(encodeQuery(query));
    },
  };
}

function wrapTransaction(target: Transaction): Transaction {
  return {
    ...wrapQueryable(target),
    options: target.options,
    commit: () => target.commit(),
    rollback: () => target.rollback(),
    ...(target.createSavepoint
      ? { createSavepoint: (name: string) => target.createSavepoint!(name) }
      : {}),
    ...(target.rollbackToSavepoint
      ? {
          rollbackToSavepoint: (name: string) =>
            target.rollbackToSavepoint!(name),
        }
      : {}),
    ...(target.releaseSavepoint
      ? { releaseSavepoint: (name: string) => target.releaseSavepoint!(name) }
      : {}),
  };
}

export function createTaipeiAdapter(
  factory: SqlDriverAdapterFactory,
): SqlDriverAdapterFactory {
  return {
    provider: factory.provider,
    adapterName: factory.adapterName,
    async connect(): Promise<SqlDriverAdapter> {
      const target = await factory.connect();
      return {
        ...wrapQueryable(target),
        // 目前 generator 未啟用 relationJoins；禁止未來悄悄走 JSON 日期路徑。
        getConnectionInfo: () => ({
          ...target.getConnectionInfo?.(),
          supportsRelationJoins: false,
        }),
        executeScript: () =>
          Promise.reject(new Error("Server 連線層不執行 Migration script")),
        async startTransaction(isolationLevel) {
          return wrapTransaction(await target.startTransaction(isolationLevel));
        },
        dispose: () => target.dispose(),
      };
    },
  };
}
