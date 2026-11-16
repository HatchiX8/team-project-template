import type {
  CreatedReport,
  ReportEquipmentOption,
  ReportProjectOption,
} from "@/app/reports/new/_block/newReport/api/types";
import { http } from "@/lib/http";

/** 送出 multipart/form-data：projectId、equipmentId、content，以及 0～5 個 files。 */
export function createErrorReport(form: FormData): Promise<CreatedReport> {
  return http.post<CreatedReport, FormData>("/error-reports", form);
}

export function listReportProjectOptions(
  signal?: AbortSignal,
): Promise<ReportProjectOption[]> {
  return http.get<ReportProjectOption[]>("/projects/report-options", {
    signal,
  });
}

export function listReportEquipmentOptions(
  projectId: string,
  signal?: AbortSignal,
): Promise<ReportEquipmentOption[]> {
  return http.get<ReportEquipmentOption[]>(
    `/projects/report-options/${encodeURIComponent(projectId)}/equipments`,
    { signal },
  );
}
