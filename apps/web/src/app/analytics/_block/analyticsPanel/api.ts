import { http } from "@/lib/http";
import type {
  AnalyticsFilters,
  AnalyticsOptions,
  AnalyticsSummary,
  AppliedFilters,
} from "@/app/analytics/_block/analyticsPanel/types";

const xlsxMimeType =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export function getAnalyticsOptions(signal: AbortSignal) {
  return http.get<AnalyticsOptions>("/analytics/filter-options", { signal });
}

export function getAnalyticsSummary(
  filters: AnalyticsFilters,
  signal: AbortSignal,
) {
  const { companyId, projectId, startDate, endDate, groupBy } = filters;
  return http.get<AnalyticsSummary>("/analytics/summary", {
    params: {
      companyId: companyId || undefined,
      projectId: projectId || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      groupBy,
    },
    signal,
  });
}

export function getAnalyticsExport(filters: AppliedFilters, signal: AbortSignal) {
  const { companyId, projectId, startDate, endDate, groupBy } = filters;
  return http.download("/analytics/export", xlsxMimeType, {
    params: {
      companyId: companyId ?? undefined,
      projectId: projectId ?? undefined,
      startDate,
      endDate,
      groupBy,
    },
    signal,
  });
}
