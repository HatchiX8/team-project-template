import type { LoginRecordStatus } from "@prisma/client";

import type { Pagination } from "@/shared/pagination.js";

/** 含起點、不含終點；省略時由 Service 套用查詢當下往前 7 天。 */
export type TimeRange = { start: Date; end: Date };

type CommonRecordQuery = {
  timeRange?: TimeRange;
  userId?: string;
  ip?: string;
};

export type LoginRecordQuery = CommonRecordQuery & {
  status?: LoginRecordStatus;
};

export type ApiRequestRecordQuery = CommonRecordQuery & {
  route?: string;
};

/** Repository 使用的查詢條件：時間區間已確定，分頁已解析。 */
export type RecordFilter<T> = Omit<T, "timeRange"> & {
  gte: Date;
  lt: Date;
  pagination: Pagination;
};

export type LoginRecordItem = {
  id: string;
  userId: string | null;
  status: LoginRecordStatus;
  failReason: string | null;
  ip: string | null;
  userAgent: string | null;
  loggedInAt: string;
};

export type ApiRequestRecordItem = {
  id: string;
  userId: string | null;
  ip: string;
  route: string;
  windowStart: string;
  requestCount: number;
};

export type RecordPage<T> = { items: T[]; total: number };
