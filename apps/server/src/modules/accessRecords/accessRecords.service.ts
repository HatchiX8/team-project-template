import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone.js";
import utc from "dayjs/plugin/utc.js";

import * as repository from "@/modules/accessRecords/accessRecords.repository.js";
import type {
  ApiRequestRecordItem,
  ApiRequestRecordQuery,
  LoginRecordItem,
  LoginRecordQuery,
  RecordPage,
  TimeRange,
} from "@/modules/accessRecords/accessRecords.types.js";
import type { Pagination } from "@/shared/pagination.js";

dayjs.extend(utc);
dayjs.extend(timezone);

const DEFAULT_RANGE_DAYS = 7;

/** 未提供時間區間時，以查詢當下為終點（不含），往前 7 天為起點（含）。 */
function resolveTimeRange(timeRange?: TimeRange): { gte: Date; lt: Date } {
  if (timeRange) return { gte: timeRange.start, lt: timeRange.end };
  const now = dayjs();
  return {
    gte: now.subtract(DEFAULT_RANGE_DAYS, "day").toDate(),
    lt: now.toDate(),
  };
}

/** API 日期時間使用含台北時區的 ISO 8601，例如 2026-11-05T14:30:00+08:00。 */
function formatDateTime(value: Date): string {
  return dayjs(value).tz("Asia/Taipei").format("YYYY-MM-DDTHH:mm:ssZ");
}

export async function listLoginRecords(
  query: LoginRecordQuery,
  pagination: Pagination,
): Promise<RecordPage<LoginRecordItem>> {
  const { timeRange, ...conditions } = query;
  const { rows, total } = await repository.findLoginRecords({
    ...conditions,
    ...resolveTimeRange(timeRange),
    pagination,
  });
  return {
    // id 為 BIGINT，以字串回傳避免超過 JavaScript 安全整數範圍時失真。
    items: rows.map((row) => ({
      id: row.id.toString(),
      userId: row.userId,
      status: row.status,
      failReason: row.failReason,
      ip: row.ip,
      userAgent: row.userAgent,
      loggedInAt: formatDateTime(row.loggedInAt),
    })),
    total,
  };
}

export async function listApiRequestRecords(
  query: ApiRequestRecordQuery,
  pagination: Pagination,
): Promise<RecordPage<ApiRequestRecordItem>> {
  const { timeRange, ...conditions } = query;
  const { rows, total } = await repository.findApiRequestRecords({
    ...conditions,
    ...resolveTimeRange(timeRange),
    pagination,
  });
  return {
    items: rows.map((row) => ({
      id: row.id.toString(),
      userId: row.userId,
      ip: row.ip,
      route: row.route,
      windowStart: formatDateTime(row.windowStart),
      requestCount: row.requestCount,
    })),
    total,
  };
}
