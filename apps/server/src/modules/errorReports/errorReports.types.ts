import { z } from "zod";

import { parseDateTime } from "@/infrastructure/database/dates.js";
import type { AuthContext } from "@/types/index.js";

// ===========================================================================
// 共用：兩個以上檔案使用，或被其他區塊的型別引用
// ===========================================================================

// ---------------------------------------------------------------------------
// 錯誤碼：對應 API Contract 的模組專屬錯誤；共用的 400／403 改用 ApplicationError。
// 使用：controller、service
// ---------------------------------------------------------------------------

const errorReportsFailures = {
  REPORT_NOT_FOUND: { status: 404, message: "找不到回報單" },
  REPORT_STATUS_INVALID: {
    status: 400,
    message: "回報單目前狀態不允許此操作",
  },
  PROJECT_NOT_AVAILABLE: {
    status: 400,
    message: "所選專案無法建立回報單",
  },
  EQUIPMENT_NOT_IN_PROJECT: {
    status: 400,
    message: "所選設備不屬於此專案",
  },
  ATTACHMENT_TYPE_NOT_ALLOWED: {
    status: 400,
    message: "附件檔案類型不在允許清單內",
  },
  ATTACHMENT_TOO_LARGE: { status: 400, message: "單一附件不可超過 20MB" },
  ATTACHMENT_LIMIT_EXCEEDED: { status: 400, message: "附件最多 5 個" },
  ASSIGNEE_NOT_ELIGIBLE: {
    status: 400,
    message: "無法指派給此人員",
  },
  REJECT_QUOTA_EXHAUSTED: { status: 400, message: "已沒有剩餘駁回次數" },
  REJECT_WINDOW_EXPIRED: { status: 400, message: "已超過可駁回的時間" },
  VENDOR_TICKET_EXISTS: { status: 400, message: "此回報單已有轉原廠工單" },
  VENDOR_TICKET_NOT_FOUND: {
    status: 404,
    message: "此回報單沒有轉原廠工單",
  },
  ATTACHMENT_NOT_FOUND: { status: 404, message: "找不到附件" },
} as const;

export type ErrorReportsErrorCode = keyof typeof errorReportsFailures;

/** 錯誤碼與訊息對應 API Contract；由本模組 Controller 轉成失敗回應。 */
export class ErrorReportsError extends Error {
  public readonly code: ErrorReportsErrorCode;
  public readonly status: 400 | 404;

  constructor(code: ErrorReportsErrorCode) {
    const failure = errorReportsFailures[code];
    super(failure.message);
    this.name = "ErrorReportsError";
    this.code = code;
    this.status = failure.status;
  }
}

// ---------------------------------------------------------------------------
// 可見範圍與列舉值
// ---------------------------------------------------------------------------

/** 回報單可見範圍，由 Service 依身分決定，Repository 轉成查詢條件。 */
export type ReportVisibility =
  | { kind: "none" }
  | { kind: "all" }
  | { kind: "company"; companyId: string }
  | { kind: "internal"; userId: string };

export type ReportStatus = "pending" | "processing" | "completed";
export type EquipmentType = "hardware" | "software";
export type MemberType = "handler" | "backup" | "dispatcher";
export type ReportLogType =
  "create" | "accept" | "dispatch" | "complete" | "reject";

export type NamedRef = { id: string; name: string };

export type EquipmentRef = {
  id: number;
  code: string;
  name: string;
  type: EquipmentType;
};

// ---------------------------------------------------------------------------
// 附件上傳；使用：controller、service
// ---------------------------------------------------------------------------

/** multer 寫入暫存位置後交給 Service 的檔案資訊。 */
export type UploadedFile = {
  originalName: string;
  storedName: string;
  absolutePath: string;
  sizeBytes: number;
};

// ---------------------------------------------------------------------------
// 列表查詢；使用：service、repository
// ---------------------------------------------------------------------------

export type ReportListFilter = {
  visibility: ReportVisibility;
  status?: ReportStatus;
  /** 客戶「我提出的」 */
  reporterId?: string;
  keyword?: { value: string; internal: boolean };
  companyId?: string;
  projectId?: string;
  equipmentType?: EquipmentType;
  /** 逾期未接單：建立時間早於此時間的 pending 單 */
  overdueBefore?: Date;
  tracked?: boolean;
  createdFrom?: Date;
};

/** 列表一筆回報單；只列 Service 使用的欄位，需與 Repository 查詢欄位一致。 */
export type ReportListRow = {
  id: string;
  code: string;
  status: ReportStatus;
  content: string;
  userId: string;
  isTracked: boolean;
  rejectQuota: number;
  rejectReason: string | null;
  createTime: Date;
  completeTime: Date | null;
  project: { id: string; name: string; company: NamedRef };
  equipment: EquipmentRef;
  user: NamedRef;
  accepter: NamedRef | null;
};

// ===========================================================================
// Controller：請求驗證 schema
// ===========================================================================

const REPORT_STATUSES = ["pending", "processing", "completed"] as const;

/** 依共用規範：只接受明確時區與秒數的 ISO 8601。 */
const dateTimeString = z.string().transform((value, context) => {
  try {
    return parseDateTime(value);
  } catch {
    context.addIssue({ code: "custom", message: "日期時間格式錯誤" });
    return z.NEVER;
  }
});

/** 去除前後空白後不可為空字串，儲存去除後的值。 */
const requiredText = z.string().trim().min(1);

export const reportIdParamsSchema = z.object({ id: z.uuid() });

export const attachmentIdParamsSchema = z.object({
  id: z
    .string()
    .regex(/^[0-9]+$/u)
    .transform(Number)
    .refine((value) => Number.isSafeInteger(value) && value > 0),
});

// 未知的 Query 參數回 400；page／pageSize 由共用分頁工具另行解析。
export const listQuerySchema = z.strictObject({
  page: z.unknown().optional(),
  pageSize: z.unknown().optional(),
  status: z.enum(REPORT_STATUSES).optional(),
  keyword: z.string().optional(),
  scope: z.enum(["mine", "company"]).optional(),
  companyId: z.uuid().optional(),
  projectId: z.uuid().optional(),
  equipmentType: z.enum(["hardware", "software"]).optional(),
  overdue: z.literal("true").optional(),
  tracked: z.literal("true").optional(),
  createdFrom: dateTimeString.optional(),
});

export const summaryQuerySchema = z.strictObject({});

export const createReportBodySchema = z.object({
  projectId: z.uuid(),
  equipmentId: z
    .string()
    .regex(/^[0-9]+$/u)
    .transform(Number)
    .refine((value) => Number.isSafeInteger(value) && value > 0),
  content: requiredText,
});

export const dispatchBodySchema = z.object({
  accepterId: z.uuid(),
  // 去除空白後為空字串時存為 NULL，不回錯誤；未提供時保留原值。
  dispatchDesc: z
    .string()
    .transform((value) => value.trim() || null)
    .nullable()
    .optional(),
});

/** 欄位全部選填，至少提供一個；文字欄位傳 null 表示清空，isTracked 不接受 null。 */
export const updateReportBodySchema = z
  .object({
    issueReason: requiredText.nullable().optional(),
    resolutionResult: requiredText.nullable().optional(),
    internalReply: requiredText.nullable().optional(),
    isTracked: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.issueReason !== undefined ||
      value.resolutionResult !== undefined ||
      value.internalReply !== undefined ||
      value.isTracked !== undefined,
  );

export const completeBodySchema = z.object({
  issueReason: requiredText,
  resolutionResult: requiredText,
});

export const rejectBodySchema = z.object({ reason: requiredText });

export const createVendorTicketBodySchema = z.object({
  content: requiredText,
  completeTime: dateTimeString.nullable().optional(),
});

export const updateVendorTicketBodySchema = z
  .object({
    content: requiredText.optional(),
    completeTime: dateTimeString.nullable().optional(),
  })
  .refine(
    (value) => value.content !== undefined || value.completeTime !== undefined,
  );

// ===========================================================================
// Service
// ===========================================================================

// ---------------------------------------------------------------------------
// 操作者
// ---------------------------------------------------------------------------

/** requireAuth 放在 response.locals.auth 的操作者；角色取自資料庫。 */
export type Actor = AuthContext;

// ---------------------------------------------------------------------------
// 請求輸入：由上方 Controller schema 驗證後的資料
// ---------------------------------------------------------------------------

export type ListQueryInput = Omit<
  z.output<typeof listQuerySchema>,
  "page" | "pageSize"
>;

export type CreateReportInput = z.output<typeof createReportBodySchema>;

export type DispatchInput = z.output<typeof dispatchBodySchema>;

export type UpdateReportInput = z.output<typeof updateReportBodySchema>;

export type CompleteInput = z.output<typeof completeBodySchema>;

export type RejectInput = z.output<typeof rejectBodySchema>;

export type CreateVendorTicketInput = z.output<
  typeof createVendorTicketBodySchema
>;

export type UpdateVendorTicketInput = z.output<
  typeof updateVendorTicketBodySchema
>;

// ---------------------------------------------------------------------------
// 附件下載
// ---------------------------------------------------------------------------

/** 下載時由 Controller 串流回應的檔案資訊。 */
export type AttachmentDownload = {
  absolutePath: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
};

// ---------------------------------------------------------------------------
// Repository 查詢結果：只列 Service 使用的欄位，需與 Repository 查詢欄位一致。
// ---------------------------------------------------------------------------

/** 回報單詳情，含附件、操作紀錄與轉原廠工單。 */
export type ReportDetailRow = {
  id: string;
  code: string;
  status: ReportStatus;
  content: string;
  issueReason: string | null;
  resolutionResult: string | null;
  internalReply: string | null;
  dispatchDesc: string | null;
  userId: string;
  isTracked: boolean;
  rejectQuota: number;
  rejectReason: string | null;
  createTime: Date;
  completeTime: Date | null;
  project: {
    id: string;
    name: string;
    company: NamedRef;
    manager: NamedRef;
    /** 專案接單人 */
    members: { user: NamedRef }[];
  };
  equipment: EquipmentRef;
  user: NamedRef;
  accepter: NamedRef | null;
  attachments: {
    id: number;
    originalName: string;
    mimeType: string;
    sizeBytes: bigint;
    createTime: Date;
  }[];
  logs: { type: ReportLogType; createTime: Date; user: NamedRef }[];
  vendorTicket: {
    content: string;
    completeTime: Date | null;
    createTime: Date;
    updateTime: Date | null;
  } | null;
};

/** 新建、逾時未接單通知所需內容，以及該專案啟用中接單人的 LINE 使用者識別。 */
export type NewReportNotice = {
  id: string;
  code: string;
  content: string;
  equipment: { code: string; name: string };
  project: {
    name: string;
    members: { user: { lineUserId: string } }[];
  };
};

/** 通知對象的 LINE 使用者識別與帳號狀態。 */
type LineRecipient = { lineUserId: string; status: "active" | "disabled" };

/** 受理、結案、駁回通知所需內容，以及回報人與目前承接者。 */
export type ReportNotice = {
  id: string;
  code: string;
  resolutionResult: string | null;
  rejectReason: string | null;
  rejectQuota: number;
  equipment: { code: string; name: string };
  project: { name: string };
  user: LineRecipient;
  accepter: LineRecipient | null;
};

// ---------------------------------------------------------------------------
// LINE 通知事件
// ---------------------------------------------------------------------------

/** 通知接單人的事件：新建回報單、逾時未接單（flows.md「LINE 通知」）。 */
export type DispatcherNoticeEvent = "new" | "overdue";

/** 通知回報人或目前承接者的事件（flows.md「LINE 通知」）。 */
export type ReportNoticeEvent = "accept" | "complete" | "reject";

// ---------------------------------------------------------------------------
// 回應資料
// ---------------------------------------------------------------------------

export type AttachmentView = {
  id: number;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createTime: string;
};

export type ReportLogView = {
  type: ReportLogType;
  /** 客戶收不到 */
  user?: NamedRef;
  createTime: string;
};

export type VendorTicketView = {
  content: string;
  completeTime: string | null;
  createTime: string;
  updateTime: string | null;
};

/** 客戶收不到的欄位不出現在回應中（不是 null），因此內部欄位皆為選填。 */
export type ReportDetail = {
  id: string;
  code: string;
  status: ReportStatus;
  content: string;
  issueReason: string | null;
  resolutionResult: string | null;
  internalReply?: string | null;
  project: NamedRef;
  company: NamedRef;
  equipment: EquipmentRef;
  reporter: NamedRef;
  accepter?: NamedRef | null;
  dispatchDesc?: string | null;
  projectManager?: NamedRef;
  dispatchers?: NamedRef[];
  isTracked?: boolean;
  isOverdue?: boolean;
  rejectQuota: number;
  rejectReason: string | null;
  rejectDeadline: string | null;
  canReject: boolean;
  createTime: string;
  completeTime: string | null;
  attachments: AttachmentView[];
  logs: ReportLogView[];
  vendorTicket?: VendorTicketView | null;
};

export type ReportListItem = {
  id: string;
  code: string;
  status: ReportStatus;
  content: string;
  project: NamedRef;
  company?: NamedRef;
  equipment: EquipmentRef;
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

export type ReportSummary = {
  pending: number;
  processing: number;
  rejected: number;
  overdue: number;
  completedToday: number;
};

export type AssigneeView = {
  id: string;
  name: string;
  memberType: "handler" | "backup";
};

// ===========================================================================
// Repository：寫入輸入
// ===========================================================================

export type NewReport = {
  id: string;
  projectId: string;
  equipmentId: number;
  userId: string;
  content: string;
  now: Date;
  attachments: {
    originalName: string;
    storedName: string;
    path: string;
    mimeType: string;
    sizeBytes: number;
  }[];
};

/** 狀態轉換時同交易寫入的操作紀錄。 */
export type LogEntry = {
  type: "accept" | "dispatch" | "complete" | "reject";
  userId: string;
};
