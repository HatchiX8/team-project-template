import { getPrismaClient } from "@/infrastructure/database/client.js";
import type {
  ApiRequestRecordQuery,
  LoginRecordQuery,
  RecordFilter,
} from "@/modules/accessRecords/accessRecords.types.js";

export async function findLoginRecords(filter: RecordFilter<LoginRecordQuery>) {
  const prisma = getPrismaClient();
  // 當頁資料與總筆數使用同一組條件。
  const where = {
    loggedInAt: { gte: filter.gte, lt: filter.lt },
    userId: filter.userId,
    ip: filter.ip,
    status: filter.status,
  };
  const [rows, total] = await Promise.all([
    prisma.loginRecord.findMany({
      where,
      select: {
        id: true,
        userId: true,
        status: true,
        failReason: true,
        ip: true,
        userAgent: true,
        loggedInAt: true,
      },
      orderBy: [{ loggedInAt: "desc" }, { id: "desc" }],
      skip: filter.pagination.skip,
      take: filter.pagination.take,
    }),
    prisma.loginRecord.count({ where }),
  ]);
  return { rows, total };
}

export async function findApiRequestRecords(
  filter: RecordFilter<ApiRequestRecordQuery>,
) {
  const prisma = getPrismaClient();
  const where = {
    windowStart: { gte: filter.gte, lt: filter.lt },
    userId: filter.userId,
    ip: filter.ip,
    route: filter.route,
  };
  const [rows, total] = await Promise.all([
    prisma.apiRequestRecord.findMany({
      where,
      select: {
        id: true,
        userId: true,
        ip: true,
        route: true,
        windowStart: true,
        requestCount: true,
      },
      orderBy: [{ windowStart: "desc" }, { id: "desc" }],
      skip: filter.pagination.skip,
      take: filter.pagination.take,
    }),
    prisma.apiRequestRecord.count({ where }),
  ]);
  return { rows, total };
}
