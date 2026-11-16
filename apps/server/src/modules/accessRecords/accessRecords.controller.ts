import type { NextFunction, Request, Response } from "express";
import { z } from "zod";

import { parseDateTime } from "@/infrastructure/database/dates.js";
import * as service from "@/modules/accessRecords/accessRecords.service.js";
import { ApplicationError } from "@/shared/application-error.js";
import { sendSuccess } from "@/shared/http-response.js";
import {
  createPaginatedData,
  parsePagination,
} from "@/shared/pagination.js";
import { parseRequestData } from "@/shared/request-validation.js";

// 必須含明確時區與秒數；格式不符時視為輸入錯誤。
const dateTimeQuery = z.string().transform((value, context) => {
  try {
    return parseDateTime(value);
  } catch {
    context.addIssue({ code: "custom", message: "日期時間格式錯誤" });
    return z.NEVER;
  }
});

// 不 trim；空字串與重複參數（陣列）皆不符合 string().min(1)。
const commonQueryShape = {
  startTime: dateTimeQuery.optional(),
  endTime: dateTimeQuery.optional(),
  userId: z.uuid().optional(),
  // 不驗證 IP 格式，才查得到後備值 unknown。
  ip: z.string().min(1).max(45).optional(),
  // 分頁由共用工具另行驗證，這裡只允許出現。
  page: z.unknown().optional(),
  pageSize: z.unknown().optional(),
};

type TimeQuery = { startTime?: Date; endTime?: Date };

/** 起訖必須成對提供，且起點早於終點。 */
function isValidTimePair({ startTime, endTime }: TimeQuery): boolean {
  if (!startTime && !endTime) return true;
  if (!startTime || !endTime) return false;
  return startTime.getTime() < endTime.getTime();
}

function toTimeRange({ startTime, endTime }: TimeQuery) {
  return startTime && endTime ? { start: startTime, end: endTime } : undefined;
}

const loginRecordQuerySchema = z
  .strictObject({
    ...commonQueryShape,
    status: z.enum(["success", "failed"]).optional(),
  })
  .refine(isValidTimePair);

const apiRequestRecordQuerySchema = z
  .strictObject({
    ...commonQueryShape,
    // 不驗證路由是否存在，才查得到後備值 /unknown。
    route: z.string().min(1).max(200).optional(),
  })
  .refine(isValidTimePair);

/** 依 HTTP 訊息格式判斷是否帶 body；查詢 API 不接受 body。 */
function rejectRequestBody(request: Request): void {
  const contentLength = Number(request.get("content-length") ?? 0);
  if (request.get("transfer-encoding") !== undefined || contentLength > 0) {
    throw new ApplicationError("invalid-input", "請求資料格式錯誤");
  }
}

export async function listLoginRecords(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    rejectRequestBody(request);
    const query = await parseRequestData(loginRecordQuerySchema, request.query);
    const pagination = await parsePagination(request.query);
    const result = await service.listLoginRecords(
      {
        timeRange: toTimeRange(query),
        userId: query.userId,
        ip: query.ip,
        status: query.status,
      },
      pagination,
    );
    sendSuccess(
      response,
      createPaginatedData(result.items, result.total, pagination),
    );
  } catch (error) {
    next(error);
  }
}

export async function listApiRequestRecords(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    rejectRequestBody(request);
    const query = await parseRequestData(
      apiRequestRecordQuerySchema,
      request.query,
    );
    const pagination = await parsePagination(request.query);
    const result = await service.listApiRequestRecords(
      {
        timeRange: toTimeRange(query),
        userId: query.userId,
        ip: query.ip,
        route: query.route,
      },
      pagination,
    );
    sendSuccess(
      response,
      createPaginatedData(result.items, result.total, pagination),
    );
  } catch (error) {
    next(error);
  }
}
