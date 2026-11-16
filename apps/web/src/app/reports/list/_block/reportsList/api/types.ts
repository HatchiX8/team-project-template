import type { ReportStatus } from "@/config/reportStatus";
import type { ReportType } from "@/config/reportType";

/** 對應 list-error-reports 的 Query；只放有值的欄位，未提供表示不篩選。 */
export type ListReportsQuery = {
  page: number;
  pageSize: number;
  status?: ReportStatus;
  keyword?: string;
  /** 只有客戶可用 */
  scope?: "mine" | "company";
  equipmentType?: ReportType;
  /** 以下只有內部人員可用 */
  overdue?: true;
  tracked?: true;
  createdFrom?: string;
};

type NamedRef = { id: string; name: string };

/** 對應 list-error-reports 的 `items`；客戶收不到的欄位為選填。 */
export type ReportListItem = {
  id: string;
  code: string;
  status: ReportStatus;
  content: string;
  project: NamedRef;
  company?: NamedRef;
  equipment: { id: number; code: string; name: string; type: ReportType };
  reporter: NamedRef;
  accepter?: NamedRef | null;
  isTracked?: boolean;
  isOverdue?: boolean;
  isMine: boolean;
  isRejected: boolean;
  canReject: boolean;
  rejectDeadline: string | null;
  createTime: string;
  completeTime: string | null;
};

export type StatusCounts = {
  all: number;
  pending: number;
  processing: number;
  completed: number;
};

export type ReportListResult = {
  items: ReportListItem[];
  total: number;
  page: number;
  pageSize: number;
  statusCounts: StatusCounts;
};

/** 對應 get-error-report-summary；只有內部人員可查詢。 */
export type ReportSummary = {
  pending: number;
  processing: number;
  rejected: number;
  overdue: number;
  completedToday: number;
};

export type RejectReportRequest = { reason: string };
