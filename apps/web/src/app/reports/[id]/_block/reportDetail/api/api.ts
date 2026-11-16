import type {
  CompleteReportRequest,
  CreateVendorTicketRequest,
  DispatchReportRequest,
  ReportAssignee,
  RejectReportRequest,
  ReportDetail,
  UpdateReportRequest,
  UpdateVendorTicketRequest,
} from "@/app/reports/[id]/_block/reportDetail/api/types";
import { http } from "@/lib/http";

export function getErrorReport(
  id: string,
  signal?: AbortSignal,
): Promise<ReportDetail> {
  return http.get<ReportDetail>(`/error-reports/${encodeURIComponent(id)}`, {
    signal,
  });
}

/** 受理回報單；成功回傳受理後的詳情，格式同 get-error-report。 */
export function acceptErrorReport(id: string): Promise<ReportDetail> {
  return http.post<ReportDetail>(
    `/error-reports/accept/${encodeURIComponent(id)}`,
  );
}

/** 查詢派工候選人：該專案的處理與備用人員，已排除目前承接者。 */
export function listReportAssignees(
  id: string,
  signal?: AbortSignal,
): Promise<ReportAssignee[]> {
  return http.get<ReportAssignee[]>(
    `/error-reports/assignees/${encodeURIComponent(id)}`,
    { signal },
  );
}

/** 派工或改派；成功回傳更新後的詳情。 */
export function dispatchErrorReport(
  id: string,
  body: DispatchReportRequest,
): Promise<ReportDetail> {
  return http.post<ReportDetail, DispatchReportRequest>(
    `/error-reports/dispatch/${encodeURIComponent(id)}`,
    body,
  );
}

/** 更新處理回覆、內部備註或是否繼續追蹤；成功回傳更新後的詳情。 */
export function updateErrorReport(
  id: string,
  body: UpdateReportRequest,
): Promise<ReportDetail> {
  return http.patch<ReportDetail, UpdateReportRequest>(
    `/error-reports/${encodeURIComponent(id)}`,
    body,
  );
}

/** 結案並寫入處理回覆；成功回傳更新後的詳情。 */
export function completeErrorReport(
  id: string,
  body: CompleteReportRequest,
): Promise<ReportDetail> {
  return http.post<ReportDetail, CompleteReportRequest>(
    `/error-reports/complete/${encodeURIComponent(id)}`,
    body,
  );
}

/** 建立轉原廠工單；成功回傳更新後的詳情。 */
export function createVendorTicket(
  id: string,
  body: CreateVendorTicketRequest,
): Promise<ReportDetail> {
  return http.post<ReportDetail, CreateVendorTicketRequest>(
    `/error-reports/vendor-ticket/${encodeURIComponent(id)}`,
    body,
  );
}

/** 修改轉原廠工單；成功回傳更新後的詳情。 */
export function updateVendorTicket(
  id: string,
  body: UpdateVendorTicketRequest,
): Promise<ReportDetail> {
  return http.patch<ReportDetail, UpdateVendorTicketRequest>(
    `/error-reports/vendor-ticket/${encodeURIComponent(id)}`,
    body,
  );
}

/** 刪除轉原廠工單；成功回傳更新後的詳情（`vendorTicket` 為 `null`）。 */
export function deleteVendorTicket(id: string): Promise<ReportDetail> {
  return http.delete<ReportDetail>(
    `/error-reports/vendor-ticket/${encodeURIComponent(id)}`,
  );
}

/** 客戶駁回結案；成功回傳更新後的詳情（狀態回到 processing）。 */
export function rejectErrorReport(id: string, reason: string): Promise<ReportDetail> {
  return http.post<ReportDetail, RejectReportRequest>(
    `/error-reports/reject/${encodeURIComponent(id)}`,
    { reason },
  );
}

/**
 * 下載附件；成功回傳檔案內容。
 * `mimeType` 為附件的 MIME 類型，用來核對回應的 Content-Type。
 */
export async function downloadReportAttachment(
  attachmentId: number,
  mimeType: string,
): Promise<Blob> {
  const { blob } = await http.download(
    `/error-reports/attachments/${encodeURIComponent(String(attachmentId))}`,
    mimeType,
  );
  return blob;
}
