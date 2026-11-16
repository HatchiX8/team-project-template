import type {
  ListReportsQuery,
  RejectReportRequest,
  ReportListResult,
  ReportSummary,
} from "@/app/reports/list/_block/reportsList/api/types";
import { http } from "@/lib/http";

export function listReports(
  query: ListReportsQuery,
  signal?: AbortSignal,
): Promise<ReportListResult> {
  return http.get<ReportListResult>("/error-reports", {
    params: query,
    signal,
  });
}

export function getReportSummary(signal?: AbortSignal): Promise<ReportSummary> {
  return http.get<ReportSummary>("/error-reports/summary", { signal });
}

/** 成功回傳回報單詳情；列表頁只需知道成功，之後重新查詢列表。 */
export function rejectReport(id: string, reason: string): Promise<unknown> {
  return http.post<unknown, RejectReportRequest>(
    `/error-reports/reject/${encodeURIComponent(id)}`,
    { reason },
  );
}
