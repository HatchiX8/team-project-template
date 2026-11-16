import type { ReportStatus } from "@/config/reportStatus";
import type { ReportType } from "@/config/reportType";

export type ReportUser = { id: string; name: string };

/** 對應 get-error-report 回應的 `logs[].type` */
export type ReportLogType = "create" | "accept" | "dispatch" | "complete" | "reject";

/** 對應 get-error-report 的 `ReportLog`；客戶收不到 `user` */
export type ReportLog = {
  type: ReportLogType;
  user?: ReportUser;
  createTime: string;
};

export type ReportAttachment = {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createTime: string;
};

export type ReportVendorTicket = {
  content: string;
  completeTime: string | null;
  createTime: string;
  updateTime: string | null;
};

/**
 * 對應 get-error-report 的 `data`。
 * 標為可選的欄位客戶收不到（不出現在回應中，而不是 `null`）。
 */
export type ReportDetail = {
  id: string;
  code: string;
  status: ReportStatus;
  content: string;
  issueReason: string | null;
  resolutionResult: string | null;
  internalReply?: string | null;
  project: { id: string; name: string };
  company: { id: string; name: string };
  equipment: { id: number; code: string; name: string; type: ReportType };
  reporter: ReportUser;
  /** 未受理為 `null` */
  accepter?: ReportUser | null;
  dispatchDesc?: string | null;
  projectManager?: ReportUser;
  dispatchers?: ReportUser[];
  isTracked?: boolean;
  isOverdue?: boolean;
  rejectQuota: number;
  rejectReason: string | null;
  rejectDeadline: string | null;
  canReject: boolean;
  createTime: string;
  /** 未完成或被駁回後為 `null` */
  completeTime: string | null;
  attachments: ReportAttachment[];
  /** 依時間由舊到新 */
  logs: ReportLog[];
  vendorTicket?: ReportVendorTicket | null;
};

/** 對應 list-report-assignees 的 `data[]`；依 memberType（handler 在前）再依名稱排序。 */
export type ReportAssignee = {
  id: string;
  name: string;
  memberType: "handler" | "backup";
};

/**
 * 對應 dispatch-error-report 的 Body。
 * `dispatchDesc` 未提供時保留上一次的派工說明；空字串由後端存為 `NULL`。
 */
export type DispatchReportRequest = {
  accepterId: string;
  dispatchDesc?: string | null;
};

/** 對應 update-error-report 的 Body；至少提供一個欄位，未提供的欄位維持原值。 */
export type UpdateReportRequest = {
  issueReason?: string | null;
  resolutionResult?: string | null;
  internalReply?: string | null;
  isTracked?: boolean;
};

/** 對應 complete-error-report 的 Body；兩欄都必填。 */
export type CompleteReportRequest = {
  issueReason: string;
  resolutionResult: string;
};

/** 對應 create-vendor-ticket 的 Body；`completeTime` 未提供視為 `null`。 */
export type CreateVendorTicketRequest = {
  content: string;
  completeTime?: string | null;
};

/** 對應 update-vendor-ticket 的 Body；至少提供一個欄位，`completeTime` 為 `null` 表示清空。 */
export type UpdateVendorTicketRequest = {
  content?: string;
  completeTime?: string | null;
};

/** 對應 reject-error-report 的 Body；去除前後空白後不可為空字串。 */
export type RejectReportRequest = { reason: string };
