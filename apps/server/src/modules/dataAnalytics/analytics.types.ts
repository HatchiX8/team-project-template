import { z } from "zod";

const grouping = z.enum(["company", "project", "month"]);
const filters = z.strictObject({
  companyId: z.uuid().optional(),
  projectId: z.uuid().optional(),
  groupBy: grouping,
});

export const summaryQuery = filters
  .extend({
    startDate: z.iso.date().optional(),
    endDate: z.iso.date().optional(),
  })
  .refine(
    ({ startDate, endDate }) =>
      (startDate === undefined) === (endDate === undefined),
  );

export const exportQuery = filters.extend({
  startDate: z.iso.date(),
  endDate: z.iso.date(),
});

export const filterOptionsResponse = z.object({
  companies: z.array(z.object({ id: z.uuid(), name: z.string() })),
  projects: z.array(
    z.object({
      id: z.uuid(),
      code: z.string(),
      name: z.string(),
      companyId: z.uuid(),
    }),
  ),
});

const appliedFilters = z.object({
  companyId: z.uuid().nullable(),
  projectId: z.uuid().nullable(),
  groupBy: grouping,
  startDate: z.iso.date(),
  endDate: z.iso.date(),
});

const metrics = z.object({
  count: z.int().nonnegative(),
  averageHours: z.number().nullable(),
  overdueCount: z.int().nonnegative(),
});

export const summaryResponse = z.object({
  appliedFilters,
  rows: z.array(metrics.extend({ key: z.string(), label: z.string() })),
  total: metrics,
});

export type SummaryQuery = z.infer<typeof summaryQuery>;
export type AppliedFilters = z.infer<typeof appliedFilters>;
export type Summary = z.infer<typeof summaryResponse>;
export type FilterOptions = z.infer<typeof filterOptionsResponse>;
export const xlsxMimeType =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
