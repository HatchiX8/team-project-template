import { z } from "zod";

import { parseRequestData } from "@/shared/request-validation.js";

const positiveIntegerQuery = z
  .string()
  .min(1)
  .refine((value) => !/[^0-9]/u.test(value))
  .transform(Number)
  .refine((value) => Number.isSafeInteger(value) && value > 0);

const paginationSchema = z
  .object({
    page: positiveIntegerQuery.optional().transform((value) => value ?? 1),
    pageSize: positiveIntegerQuery
      .optional()
      .transform((value) => Math.min(value ?? 10, 100)),
  })
  .refine(({ page, pageSize }) => Number.isSafeInteger((page - 1) * pageSize))
  .transform(({ page, pageSize }) => ({
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  }));

export type Pagination = z.output<typeof paginationSchema>;

export type PaginatedData<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

/** 只解析分頁欄位；其他查詢條件仍由模組 schema 驗證，不修改原始 Query。 */
export function parsePagination(
  query: Record<string, unknown>,
): Promise<Pagination> {
  return parseRequestData(paginationSchema, {
    page: query.page,
    pageSize: query.pageSize,
  });
}

/** items 與 total 由相同篩選／權限範圍的 Repository 查詢提供。 */
export function createPaginatedData<T>(
  items: T[],
  total: number,
  pagination: Pick<Pagination, "page" | "pageSize">,
): PaginatedData<T> {
  return {
    items,
    total,
    page: pagination.page,
    pageSize: pagination.pageSize,
  };
}
