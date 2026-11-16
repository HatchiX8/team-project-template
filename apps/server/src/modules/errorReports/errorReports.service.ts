import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone.js";
import utc from "dayjs/plugin/utc.js";

import { taipeiDayRange } from "@/infrastructure/database/dates.js";
import {
  buildLiffUrl,
  pushLineMessage,
  type LineMessage,
} from "@/infrastructure/line/messaging.js";
import { PUBLIC_ROOT } from "@/middlewares/multer/index.js";
import * as repository from "@/modules/errorReports/errorReports.repository.js";
import { ErrorReportsError } from "@/modules/errorReports/errorReports.types.js";
import type {
  Actor,
  AssigneeView,
  AttachmentDownload,
  CompleteInput,
  CreateReportInput,
  CreateVendorTicketInput,
  DispatcherNoticeEvent,
  DispatchInput,
  ListQueryInput,
  NamedRef,
  NewReportNotice,
  RejectInput,
  ReportDetail,
  ReportDetailRow,
  ReportListFilter,
  ReportListItem,
  ReportListResult,
  ReportListRow,
  ReportNotice,
  ReportNoticeEvent,
  ReportStatus,
  ReportSummary,
  ReportVisibility,
  UpdateReportInput,
  UpdateVendorTicketInput,
  UploadedFile,
} from "@/modules/errorReports/errorReports.types.js";
import { ApplicationError } from "@/shared/application-error.js";
import type { Pagination } from "@/shared/pagination.js";

dayjs.extend(utc);
dayjs.extend(timezone);

const TAIPEI = "Asia/Taipei";
/** 附件存放於 public/<模組資料夾>/<回報單 ID>/ */
export const ATTACHMENT_MODULE_DIR = "errorReports";
export const ATTACHMENT_MAX_SIZE_BYTES = 20 * 1024 * 1024;
export const ATTACHMENT_MAX_COUNT = 5;
/** 建立後滿此分鐘數仍為 pending 即為逾時未接單（flows.md「LINE 通知」）。 */
const OVERDUE_MINUTES = 15;
const REJECT_WINDOW_HOURS = 24;
const CODE_MAX_SERIAL = 999;
const CODE_CREATE_ATTEMPTS = 5;

/** 允許的副檔名與對應 MIME；MIME 由副檔名決定，不採用用戶端宣告值。 */
const ATTACHMENT_MIME_TYPES: Readonly<Record<string, string>> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
  txt: "text/plain",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  // SQL 僅存檔，系統不執行其內容。
  sql: "application/sql",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

// ---------------------------------------------------------------------------
// 身分與可見範圍
// ---------------------------------------------------------------------------

/** 沒有回報單查看權限的角色。 */
const NO_VIEW_ROLES: ReadonlySet<string> = new Set(["analyst"]);

function isCustomer(actor: Actor): boolean {
  return actor.roleId === "user";
}

function isAdmin(actor: Actor): boolean {
  return actor.roleId === "admin";
}

/** 檢查順序第 1 步：沒有查看權限的角色一律 403。 */
function assertCanViewReports(actor: Actor): void {
  if (NO_VIEW_ROLES.has(actor.roleId)) {
    throw new ApplicationError("forbidden");
  }
}

async function resolveVisibility(actor: Actor): Promise<ReportVisibility> {
  assertCanViewReports(actor);
  if (isAdmin(actor)) return { kind: "all" };
  if (isCustomer(actor)) {
    const companyId = await repository.findUserCompanyId(actor.userId);
    return companyId ? { kind: "company", companyId } : { kind: "none" };
  }
  return { kind: "internal", userId: actor.userId };
}

/** 檢查順序第 2 步：不存在或不可見都回 REPORT_NOT_FOUND。 */
async function loadVisibleReport(actor: Actor, id: string) {
  const visibility = await resolveVisibility(actor);
  const report = await repository.findVisibleReport(id, visibility);
  if (!report) throw new ErrorReportsError("REPORT_NOT_FOUND");
  return report;
}

async function isProjectDispatcher(
  projectId: string,
  userId: string,
): Promise<boolean> {
  const member = await repository.findMember(projectId, userId);
  return member?.type === "dispatcher";
}

/** 目前承接者或系統管理者才能處理回報單、內部備註、追蹤與轉原廠工單。 */
function assertCanHandle(
  actor: Actor,
  report: { accepterId: string | null },
): void {
  if (isAdmin(actor) || report.accepterId === actor.userId) return;
  throw new ApplicationError("forbidden");
}

async function assertCanDispatch(
  actor: Actor,
  report: { projectId: string },
): Promise<void> {
  if (isAdmin(actor)) return;
  if (await isProjectDispatcher(report.projectId, actor.userId)) return;
  throw new ApplicationError("forbidden");
}

function assertStatus(
  report: { status: string },
  expected: "pending" | "processing" | "completed",
): void {
  if (report.status !== expected) {
    throw new ErrorReportsError("REPORT_STATUS_INVALID");
  }
}

// ---------------------------------------------------------------------------
// 回應組裝
// ---------------------------------------------------------------------------

function formatDateTime(value: Date): string {
  return dayjs(value).tz(TAIPEI).format();
}

function formatNullableDateTime(value: Date | null): string | null {
  return value ? formatDateTime(value) : null;
}

function toNamedRef(value: { id: string; name: string }): NamedRef {
  return { id: value.id, name: value.name };
}

function overdueBefore(now: Date): Date {
  return new Date(now.getTime() - OVERDUE_MINUTES * 60 * 1000);
}

function rejectDeadline(completeTime: Date | null): Date | null {
  return completeTime
    ? new Date(completeTime.getTime() + REJECT_WINDOW_HOURS * 60 * 60 * 1000)
    : null;
}

function isOverdue(
  report: { status: string; createTime: Date },
  now: Date,
): boolean {
  return report.status === "pending" && report.createTime < overdueBefore(now);
}

/** 只有身為客戶的回報人能駁回；系統管理者一律為 false。 */
function canReject(
  actor: Actor,
  report: {
    status: string;
    userId: string;
    rejectQuota: number;
    completeTime: Date | null;
  },
  now: Date,
): boolean {
  const deadline = rejectDeadline(report.completeTime);
  return (
    isCustomer(actor) &&
    report.userId === actor.userId &&
    report.status === "completed" &&
    report.rejectQuota > 0 &&
    deadline !== null &&
    now < deadline
  );
}

function toDetail(actor: Actor, row: ReportDetailRow, now: Date): ReportDetail {
  const customer = isCustomer(actor);
  const detail: ReportDetail = {
    id: row.id,
    code: row.code,
    status: row.status,
    content: row.content,
    issueReason: row.issueReason,
    resolutionResult: row.resolutionResult,
    project: toNamedRef(row.project),
    company: toNamedRef(row.project.company),
    equipment: {
      id: row.equipment.id,
      code: row.equipment.code,
      name: row.equipment.name,
      type: row.equipment.type,
    },
    reporter: toNamedRef(row.user),
    rejectQuota: row.rejectQuota,
    rejectReason: row.rejectReason,
    rejectDeadline: formatNullableDateTime(rejectDeadline(row.completeTime)),
    canReject: canReject(actor, row, now),
    createTime: formatDateTime(row.createTime),
    completeTime: formatNullableDateTime(row.completeTime),
    attachments: row.attachments.map((attachment) => ({
      id: attachment.id,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      sizeBytes: Number(attachment.sizeBytes),
      createTime: formatDateTime(attachment.createTime),
    })),
    logs: row.logs.map((log) => ({
      type: log.type,
      ...(!customer && { user: toNamedRef(log.user) }),
      createTime: formatDateTime(log.createTime),
    })),
  };
  if (customer) return detail;

  return {
    ...detail,
    internalReply: row.internalReply,
    accepter: row.accepter ? toNamedRef(row.accepter) : null,
    dispatchDesc: row.dispatchDesc,
    projectManager: toNamedRef(row.project.manager),
    dispatchers: row.project.members.map((member) => toNamedRef(member.user)),
    isTracked: row.isTracked,
    isOverdue: isOverdue(row, now),
    vendorTicket: row.vendorTicket
      ? {
          content: row.vendorTicket.content,
          completeTime: formatNullableDateTime(row.vendorTicket.completeTime),
          createTime: formatDateTime(row.vendorTicket.createTime),
          updateTime: formatNullableDateTime(row.vendorTicket.updateTime),
        }
      : null,
  };
}

function toListItem(
  actor: Actor,
  row: ReportListRow,
  now: Date,
): ReportListItem {
  const item: ReportListItem = {
    id: row.id,
    code: row.code,
    status: row.status,
    content: row.content,
    project: toNamedRef(row.project),
    equipment: {
      id: row.equipment.id,
      code: row.equipment.code,
      name: row.equipment.name,
      type: row.equipment.type,
    },
    reporter: toNamedRef(row.user),
    isMine: row.userId === actor.userId,
    isRejected: row.rejectReason !== null,
    canReject: canReject(actor, row, now),
    rejectDeadline: formatNullableDateTime(rejectDeadline(row.completeTime)),
    createTime: formatDateTime(row.createTime),
    completeTime: formatNullableDateTime(row.completeTime),
  };
  if (isCustomer(actor)) return item;

  return {
    ...item,
    company: toNamedRef(row.project.company),
    accepter: row.accepter ? toNamedRef(row.accepter) : null,
    isTracked: row.isTracked,
    isOverdue: isOverdue(row, now),
  };
}

/** 寫入成功後重新讀取詳情；可見範圍已於操作前確認。 */
async function getDetailAfterWrite(
  actor: Actor,
  id: string,
): Promise<ReportDetail> {
  const row = await repository.findReportDetail(id);
  if (!row) throw new ErrorReportsError("REPORT_NOT_FOUND");
  return toDetail(actor, row, new Date());
}

// ---------------------------------------------------------------------------
// 查詢
// ---------------------------------------------------------------------------

export async function listReports(
  actor: Actor,
  query: ListQueryInput,
  pagination: Pagination,
): Promise<ReportListResult> {
  const visibility = await resolveVisibility(actor);
  const customer = isCustomer(actor);

  // 不適用於登入者角色的參數回 400。
  const invalidForRole = customer
    ? query.companyId !== undefined ||
      query.overdue !== undefined ||
      query.tracked !== undefined ||
      query.createdFrom !== undefined
    : query.scope !== undefined;
  if (invalidForRole) {
    throw new ApplicationError("invalid-input", "請求資料格式錯誤");
  }

  const now = new Date();
  const filter: ReportListFilter = {
    visibility,
    status: query.status,
    reporterId:
      customer && (query.scope ?? "mine") === "mine" ? actor.userId : undefined,
    keyword:
      query.keyword !== undefined && query.keyword !== ""
        ? { value: query.keyword, internal: !customer }
        : undefined,
    companyId: query.companyId,
    projectId: query.projectId,
    equipmentType: query.equipmentType,
    overdueBefore: query.overdue ? overdueBefore(now) : undefined,
    tracked: query.tracked ? true : undefined,
    createdFrom: query.createdFrom,
  };

  const { items, total, statusGroups } = await repository.findReportList(
    filter,
    pagination,
  );
  const statusCounts = { all: 0, pending: 0, processing: 0, completed: 0 };
  for (const group of statusGroups) {
    statusCounts[group.status] = group.count;
    statusCounts.all += group.count;
  }

  return {
    items: items.map((row) => toListItem(actor, row, now)),
    total,
    page: pagination.page,
    pageSize: pagination.pageSize,
    statusCounts,
  };
}

export async function getSummary(actor: Actor): Promise<ReportSummary> {
  // 只有內部人員可查詢。
  if (isCustomer(actor)) throw new ApplicationError("forbidden");
  const visibility = await resolveVisibility(actor);
  const now = new Date();
  const today = taipeiDayRange(dayjs(now).tz(TAIPEI).format("YYYY-MM-DD"));
  return await repository.countSummary(visibility, overdueBefore(now), today);
}

export async function getReport(
  actor: Actor,
  id: string,
): Promise<ReportDetail> {
  await loadVisibleReport(actor, id);
  return await getDetailAfterWrite(actor, id);
}

export async function listAssignees(
  actor: Actor,
  id: string,
): Promise<AssigneeView[]> {
  const report = await loadVisibleReport(actor, id);
  await assertCanDispatch(actor, report);
  assertStatus(report, "processing");

  const members = await repository.findMembersByTypes(report.projectId, [
    "handler",
    "backup",
  ]);
  const typeOrder = { handler: 0, backup: 1 } as const;
  return members
    .filter(
      (member): member is typeof member & { type: "handler" | "backup" } =>
        member.type !== "dispatcher" && member.user.id !== report.accepterId,
    )
    .map((member) => ({
      id: member.user.id,
      name: member.user.name,
      memberType: member.type,
    }))
    .sort(
      (a, b) =>
        typeOrder[a.memberType] - typeOrder[b.memberType] ||
        a.name.localeCompare(b.name, "zh-Hant"),
    );
}

// ---------------------------------------------------------------------------
// 建立回報單與附件
// ---------------------------------------------------------------------------

/** 上傳前先確認角色，避免無權限者的檔案寫入磁碟。 */
export function assertCanCreateReport(actor: Actor): void {
  if (isCustomer(actor) || isAdmin(actor)) return;
  throw new ApplicationError("forbidden");
}

function getAttachmentExtension(originalName: string): string {
  return path.extname(originalName).slice(1).toLowerCase();
}

export function isAllowedAttachment(originalName: string): boolean {
  return Object.hasOwn(
    ATTACHMENT_MIME_TYPES,
    getAttachmentExtension(originalName),
  );
}

/** 刪除尚未寫入資料庫的上傳檔；刪除失敗只記錄 Log，不覆蓋原本的錯誤。 */
export async function discardUploadedFiles(
  files: readonly UploadedFile[],
): Promise<void> {
  await Promise.all(
    files.map((file) =>
      fs.rm(file.absolutePath, { force: true }).catch(() => {
        console.error("刪除暫存附件失敗");
      }),
    ),
  );
}

function getCodePrefix(now: Date): string {
  return `SR-${dayjs(now).tz(TAIPEI).format("YYYYMMDD")}-`;
}

async function nextReportCode(now: Date): Promise<string> {
  const prefix = getCodePrefix(now);
  const latest = await repository.findLatestCodeWithPrefix(prefix);
  const serial = latest ? Number(latest.slice(prefix.length)) + 1 : 1;
  if (!Number.isSafeInteger(serial) || serial > CODE_MAX_SERIAL) {
    throw new Error("當日回報單流水號已用盡");
  }
  return `${prefix}${String(serial).padStart(3, "0")}`;
}

export async function createReport(
  actor: Actor,
  input: CreateReportInput,
  files: readonly UploadedFile[],
): Promise<ReportDetail> {
  const reportId = randomUUID();
  const reportDir = path.join(PUBLIC_ROOT, ATTACHMENT_MODULE_DIR, reportId);
  let created = false;
  try {
    assertCanCreateReport(actor);

    const project = await repository.findProject(input.projectId);
    if (!project || project.status !== "active") {
      throw new ErrorReportsError("PROJECT_NOT_AVAILABLE");
    }
    if (isCustomer(actor)) {
      const companyId = await repository.findUserCompanyId(actor.userId);
      if (!companyId || project.companyId !== companyId) {
        throw new ErrorReportsError("PROJECT_NOT_AVAILABLE");
      }
    }

    const equipment = await repository.findEquipment(input.equipmentId);
    if (!equipment || equipment.projectId !== project.id) {
      throw new ErrorReportsError("EQUIPMENT_NOT_IN_PROJECT");
    }

    // 一單一個附件資料夾：從 multer 暫存位置搬到回報單資料夾。
    const attachments = [];
    if (files.length > 0) await fs.mkdir(reportDir, { recursive: true });
    for (const file of files) {
      await fs.rename(file.absolutePath, path.join(reportDir, file.storedName));
      attachments.push({
        originalName: file.originalName,
        storedName: file.storedName,
        path: [ATTACHMENT_MODULE_DIR, reportId, file.storedName].join("/"),
        mimeType:
          ATTACHMENT_MIME_TYPES[getAttachmentExtension(file.originalName)],
        sizeBytes: file.sizeBytes,
      });
    }

    // 單號以當日最大值 +1 產生；同時建單撞到 UNIQUE 時重新產生。
    for (let attempt = 1; ; attempt += 1) {
      const now = new Date();
      try {
        await repository.createReport(
          {
            id: reportId,
            projectId: project.id,
            equipmentId: equipment.id,
            userId: actor.userId,
            content: input.content,
            now,
            attachments,
          },
          await nextReportCode(now),
        );
        break;
      } catch (error) {
        if (
          attempt < CODE_CREATE_ATTEMPTS &&
          repository.isUniqueViolation(error)
        ) {
          continue;
        }
        throw error;
      }
    }
    created = true;

    // 交易成功後才通知；不等待推播完成，通知失敗也不影響建單結果。
    void notifyDispatchers(reportId, "new");
    return await getDetailAfterWrite(actor, reportId);
  } catch (error) {
    if (!created) {
      // 交易失敗時不得留下沒有對應資料列的檔案。
      await discardUploadedFiles(files);
      await fs.rm(reportDir, { recursive: true, force: true }).catch(() => {
        console.error("刪除回報單附件資料夾失敗");
      });
    }
    throw error;
  }
}

// ---------------------------------------------------------------------------
// LINE 通知
// ---------------------------------------------------------------------------

const NOTICE_CONTENT_MAX_LENGTH = 60;

/** 問題描述摘要：空白壓成一格，超過長度以「…」截斷。 */
function summarize(text: string, maxLength: number): string {
  const chars = [...text.replace(/\s+/gu, " ").trim()];
  return chars.length > maxLength
    ? `${chars.slice(0, maxLength).join("")}…`
    : chars.join("");
}

function flexField(label: string, value: string): LineMessage {
  return {
    type: "box",
    layout: "baseline",
    spacing: "sm",
    contents: [
      { type: "text", text: label, size: "sm", color: "#888888", flex: 2 },
      { type: "text", text: value, size: "sm", wrap: true, flex: 5 },
    ],
  };
}

const DISPATCHER_NOTICE_LABEL: Record<DispatcherNoticeEvent, string> = {
  new: "新建回報單",
  overdue: "逾時未接單",
};

function buildDispatcherMessage(
  notice: NewReportNotice,
  event: DispatcherNoticeEvent,
): LineMessage {
  const title = event === "new" ? "新回報單" : "逾時未接單";
  return {
    type: "flex",
    altText: `${title} ${notice.code}`,
    contents: {
      type: "bubble",
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        contents: [
          { type: "text", text: title, weight: "bold", size: "lg" },
          flexField("單號", notice.code),
          flexField("專案", notice.project.name),
          flexField("設備", `${notice.equipment.code} ${notice.equipment.name}`),
          flexField("問題描述", summarize(notice.content, NOTICE_CONTENT_MAX_LENGTH)),
          ...(event === "overdue"
            ? [
                {
                  type: "text",
                  text: `已建立超過 ${OVERDUE_MINUTES} 分鐘仍未受理，請盡快處理。`,
                  size: "sm",
                  color: "#888888",
                  wrap: true,
                },
              ]
            : []),
        ],
      },
      footer: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "button",
            style: "primary",
            action: {
              type: "uri",
              label: "查看並接單",
              uri: buildLiffUrl(`/reports/${notice.id}`),
            },
          },
        ],
      },
    },
  };
}

/** 推播逾時或連線中斷，無法確認 LINE 是否已接受請求。 */
function isUnknownPushResult(reason: unknown): boolean {
  // AbortSignal.timeout 逾時為 TimeoutError；fetch 連線失敗為 TypeError。
  return (
    reason instanceof Error &&
    (reason.name === "TimeoutError" ||
      reason.name === "AbortError" ||
      reason instanceof TypeError)
  );
}

/**
 * 以 LINE 通知該專案啟用中的接單人（flows.md「LINE 通知」）。
 * 同一事件至少一位接單人收到即視為寄出成功，message_send_count 只 +1。
 * 任何失敗只記錄 Log，不拋出，避免影響已完成的主流程；失敗不重試、不補送。
 */
async function notifyDispatchers(
  reportId: string,
  event: DispatcherNoticeEvent,
): Promise<void> {
  const label = DISPATCHER_NOTICE_LABEL[event];
  try {
    const notice = await repository.findNewReportNotice(reportId);
    if (!notice) return;
    const lineUserIds = notice.project.members.map((member) => member.user.lineUserId);
    if (lineUserIds.length === 0) {
      console.warn(`${label} LINE 通知未發送：專案沒有啟用中的接單人（${notice.code}）`);
      return;
    }

    const message = buildDispatcherMessage(notice, event);
    const results = await Promise.allSettled(
      lineUserIds.map((lineUserId) => pushLineMessage(lineUserId, [message])),
    );
    const failures = results.filter((result) => result.status === "rejected");
    if (failures.length > 0) {
      // 逾時或連線中斷記為結果不明，不記成成功（architecture.md「逾時未接單排程」）。
      const unknown = failures.filter((result) => isUnknownPushResult(result.reason)).length;
      console.error(
        `${label} LINE 通知未全部成功（${notice.code}）：成功 ${results.length - failures.length}、失敗 ${failures.length - unknown}、結果不明 ${unknown}，共 ${results.length} 位接單人`,
      );
    }
    if (failures.length < results.length) {
      await repository.incrementMessageSendCount(reportId);
    }
  } catch (error) {
    console.error(
      `${label} LINE 通知處理失敗：${error instanceof Error ? error.message : "未知錯誤"}`,
    );
  }
}

/**
 * 逾時未接單排程的業務步驟（architecture.md「逾時未接單排程」）。
 * 對建立滿 15 分鐘仍為 pending、overdue_status 為 false 的單：
 * 先以條件式更新改為 true 取得發送權，再通知該專案接單人；之後同一單不再發送，
 * 推播失敗或結果不明也不重試、不補送。
 */
export async function notifyOverdueReports(now: Date = new Date()): Promise<void> {
  const cutoff = overdueBefore(now);
  const candidates = await repository.findOverdueNoticeCandidates(cutoff);
  for (const { id } of candidates) {
    try {
      if (!(await repository.claimOverdueNotice(id, cutoff))) continue;
    } catch (error) {
      console.error(
        `逾時未接單通知標記失敗（${id}）：${error instanceof Error ? error.message : "未知錯誤"}`,
      );
      continue;
    }
    await notifyDispatchers(id, "overdue");
  }
}

const REPORT_NOTICE_LABEL: Record<ReportNoticeEvent, string> = {
  accept: "受理",
  complete: "結案",
  reject: "駁回",
};

function noticeButton(label: string, reportId: string): LineMessage {
  return {
    type: "box",
    layout: "vertical",
    contents: [
      {
        type: "button",
        style: "primary",
        action: { type: "uri", label, uri: buildLiffUrl(`/reports/${reportId}`) },
      },
    ],
  };
}

function noticeHint(text: string): LineMessage {
  return { type: "text", text, size: "sm", color: "#888888", wrap: true };
}

/** 受理、結案通知回報人；駁回通知目前承接者。 */
function buildReportEventMessage(
  notice: ReportNotice,
  event: ReportNoticeEvent,
): LineMessage {
  const fields = [
    flexField("單號", notice.code),
    flexField("專案", notice.project.name),
    flexField("設備", `${notice.equipment.code} ${notice.equipment.name}`),
  ];
  let title: string;
  let extra: LineMessage[];
  let buttonLabel: string;

  if (event === "accept") {
    title = "回報單已受理";
    extra = [noticeHint("處理人員已開始處理，結案時會再通知您。")];
    buttonLabel = "查看回報單";
  } else if (event === "complete") {
    // 附駁回操作入口：詳情頁提供駁回按鈕；沒有剩餘駁回次數時不提示駁回。
    const canReject = notice.rejectQuota > 0;
    title = "回報單已結案";
    extra = [
      flexField("處理結果", summarize(notice.resolutionResult ?? "", NOTICE_CONTENT_MAX_LENGTH)),
      ...(canReject
        ? [noticeHint(`如問題仍未解決，可於結案後 ${REJECT_WINDOW_HOURS} 小時內駁回一次。`)]
        : []),
    ];
    buttonLabel = canReject ? "查看結案內容／駁回" : "查看結案內容";
  } else {
    title = "客戶駁回結案";
    extra = [
      flexField("駁回原因", summarize(notice.rejectReason ?? "", NOTICE_CONTENT_MAX_LENGTH)),
      noticeHint("回報單已回到處理中，請重新處理。"),
    ];
    buttonLabel = "查看並處理";
  }

  return {
    type: "flex",
    altText: `${title} ${notice.code}`,
    contents: {
      type: "bubble",
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        contents: [
          { type: "text", text: title, weight: "bold", size: "lg" },
          ...fields,
          ...extra,
        ],
      },
      footer: noticeButton(buttonLabel, notice.id),
    },
  };
}

/**
 * 受理、結案後以 LINE 通知回報人；駁回後通知目前承接者（flows.md「LINE 通知」）。
 * 只通知啟用中的使用者；寄出成功時 message_send_count +1。
 * 任何失敗只記錄 Log，不拋出，避免影響已完成的狀態轉換。
 */
async function notifyReportEvent(
  reportId: string,
  event: ReportNoticeEvent,
): Promise<void> {
  const label = REPORT_NOTICE_LABEL[event];
  try {
    const notice = await repository.findReportNotice(reportId);
    if (!notice) return;
    const recipient = event === "reject" ? notice.accepter : notice.user;
    if (!recipient || recipient.status !== "active") return;

    try {
      await pushLineMessage(recipient.lineUserId, [buildReportEventMessage(notice, event)]);
    } catch (error) {
      console.error(
        `${label} LINE 通知失敗（${notice.code}）：${error instanceof Error ? error.message : "未知錯誤"}`,
      );
      return;
    }
    await repository.incrementMessageSendCount(reportId);
  } catch (error) {
    console.error(
      `${label} LINE 通知處理失敗：${error instanceof Error ? error.message : "未知錯誤"}`,
    );
  }
}

// ---------------------------------------------------------------------------
// 狀態轉換
// ---------------------------------------------------------------------------

export async function acceptReport(
  actor: Actor,
  id: string,
): Promise<ReportDetail> {
  const report = await loadVisibleReport(actor, id);
  // 只有該專案接單人可受理；系統管理者亦同。
  if (!(await isProjectDispatcher(report.projectId, actor.userId))) {
    throw new ApplicationError("forbidden");
  }
  assertStatus(report, "pending");

  const updated = await repository.acceptReport(id, actor.userId, new Date());
  if (!updated) throw new ErrorReportsError("REPORT_STATUS_INVALID");

  // 交易成功後才通知回報人；不等待推播完成，通知失敗也不影響受理結果。
  void notifyReportEvent(id, "accept");
  return await getDetailAfterWrite(actor, id);
}

export async function dispatchReport(
  actor: Actor,
  id: string,
  input: DispatchInput,
): Promise<ReportDetail> {
  const report = await loadVisibleReport(actor, id);
  await assertCanDispatch(actor, report);
  assertStatus(report, "processing");

  const assignee = await repository.findMember(
    report.projectId,
    input.accepterId,
  );
  if (
    !assignee ||
    (assignee.type !== "handler" && assignee.type !== "backup") ||
    assignee.user.status !== "active" ||
    assignee.user.id === report.accepterId
  ) {
    throw new ErrorReportsError("ASSIGNEE_NOT_ELIGIBLE");
  }

  const updated = await repository.dispatchReport(
    id,
    {
      currentAccepterId: report.accepterId,
      accepterId: input.accepterId,
      dispatchDesc: input.dispatchDesc,
    },
    actor.userId,
    new Date(),
  );
  if (!updated) throw new ErrorReportsError("REPORT_STATUS_INVALID");

  // Web 小鈴鐺通知待通知模組串接；不發 LINE。
  return await getDetailAfterWrite(actor, id);
}

export async function completeReport(
  actor: Actor,
  id: string,
  input: CompleteInput,
): Promise<ReportDetail> {
  const report = await loadVisibleReport(actor, id);
  assertCanHandle(actor, report);
  assertStatus(report, "processing");

  const updated = await repository.completeReport(
    id,
    input,
    actor.userId,
    new Date(),
  );
  if (!updated) throw new ErrorReportsError("REPORT_STATUS_INVALID");

  // 交易成功後才通知回報人並附駁回入口；不等待推播完成，通知失敗也不影響結案結果。
  void notifyReportEvent(id, "complete");
  return await getDetailAfterWrite(actor, id);
}

export async function rejectReport(
  actor: Actor,
  id: string,
  input: RejectInput,
): Promise<ReportDetail> {
  const report = await loadVisibleReport(actor, id);
  // 只有身為客戶的回報人可駁回；系統管理者自己建立的測試單也不可。
  if (!isCustomer(actor) || report.userId !== actor.userId) {
    throw new ApplicationError("forbidden");
  }
  assertStatus(report, "completed");
  if (report.rejectQuota <= 0) {
    throw new ErrorReportsError("REJECT_QUOTA_EXHAUSTED");
  }
  const now = new Date();
  const deadline = rejectDeadline(report.completeTime);
  if (!deadline || now >= deadline) {
    throw new ErrorReportsError("REJECT_WINDOW_EXPIRED");
  }

  const updated = await repository.rejectReport(
    id,
    {
      reason: input.reason,
      completedAfter: new Date(
        now.getTime() - REJECT_WINDOW_HOURS * 60 * 60 * 1000,
      ),
    },
    actor.userId,
    now,
  );
  if (!updated) throw new ErrorReportsError("REPORT_STATUS_INVALID");

  // 交易成功後才通知目前承接者；不等待推播完成，通知失敗也不影響駁回結果。
  void notifyReportEvent(id, "reject");
  return await getDetailAfterWrite(actor, id);
}

// ---------------------------------------------------------------------------
// 一般欄位更新
// ---------------------------------------------------------------------------

/** 依提供的欄位推導狀態條件；無法同時滿足或不符時整筆拒絕，不寫入任何欄位。 */
function requiredStatusForUpdate(
  input: UpdateReportInput,
): ReportStatus | undefined | null {
  const needsProcessing =
    input.issueReason !== undefined || input.resolutionResult !== undefined;
  const needsCompleted = input.isTracked !== undefined;
  if (needsProcessing && needsCompleted) return null;
  if (needsProcessing) return "processing";
  if (needsCompleted) return "completed";
  // 只有 internalReply：不限狀態。
  return undefined;
}

export async function updateReport(
  actor: Actor,
  id: string,
  input: UpdateReportInput,
): Promise<ReportDetail> {
  const report = await loadVisibleReport(actor, id);
  assertCanHandle(actor, report);

  const requiredStatus = requiredStatusForUpdate(input);
  if (requiredStatus === null) {
    throw new ErrorReportsError("REPORT_STATUS_INVALID");
  }
  if (requiredStatus) assertStatus(report, requiredStatus);

  // 條件式更新：所有提供的欄位一次寫入；狀態已被其他操作改變時不寫入。
  const updated = await repository.updateReportFields(
    id,
    requiredStatus,
    {
      issueReason: input.issueReason,
      resolutionResult: input.resolutionResult,
      internalReply: input.internalReply,
      isTracked: input.isTracked,
    },
    actor.userId,
    new Date(),
  );
  if (!updated) throw new ErrorReportsError("REPORT_STATUS_INVALID");
  return await getDetailAfterWrite(actor, id);
}

// ---------------------------------------------------------------------------
// 轉原廠工單
// ---------------------------------------------------------------------------

export async function createVendorTicket(
  actor: Actor,
  id: string,
  input: CreateVendorTicketInput,
): Promise<ReportDetail> {
  const report = await loadVisibleReport(actor, id);
  assertCanHandle(actor, report);
  assertStatus(report, "completed");
  if (await repository.vendorTicketExists(id)) {
    throw new ErrorReportsError("VENDOR_TICKET_EXISTS");
  }

  try {
    await repository.createVendorTicket(
      id,
      { content: input.content, completeTime: input.completeTime ?? null },
      actor.userId,
      new Date(),
    );
  } catch (error) {
    // 同時建立時由 report_id 唯一約束擋下後到者。
    if (repository.isUniqueViolation(error)) {
      throw new ErrorReportsError("VENDOR_TICKET_EXISTS");
    }
    throw error;
  }
  return await getDetailAfterWrite(actor, id);
}

export async function updateVendorTicket(
  actor: Actor,
  id: string,
  input: UpdateVendorTicketInput,
): Promise<ReportDetail> {
  const report = await loadVisibleReport(actor, id);
  assertCanHandle(actor, report);

  const updated = await repository.updateVendorTicket(
    id,
    { content: input.content, completeTime: input.completeTime },
    actor.userId,
    new Date(),
  );
  if (!updated) throw new ErrorReportsError("VENDOR_TICKET_NOT_FOUND");
  return await getDetailAfterWrite(actor, id);
}

export async function deleteVendorTicket(
  actor: Actor,
  id: string,
): Promise<ReportDetail> {
  const report = await loadVisibleReport(actor, id);
  assertCanHandle(actor, report);

  const deleted = await repository.deleteVendorTicket(id);
  if (!deleted) throw new ErrorReportsError("VENDOR_TICKET_NOT_FOUND");
  return await getDetailAfterWrite(actor, id);
}

// ---------------------------------------------------------------------------
// 附件下載
// ---------------------------------------------------------------------------

export async function getAttachmentDownload(
  actor: Actor,
  attachmentId: number,
): Promise<AttachmentDownload> {
  const visibility = await resolveVisibility(actor);
  const notFound = new ErrorReportsError("ATTACHMENT_NOT_FOUND");

  const attachment = await repository.findAttachment(attachmentId);
  if (!attachment) throw notFound;
  // 所屬回報單不可見時視同附件不存在。
  const report = await repository.findVisibleReport(
    attachment.reportId,
    visibility,
  );
  if (!report) throw notFound;

  // 只允許讀取附件根目錄內的檔案。
  const absolutePath = path.resolve(PUBLIC_ROOT, attachment.path);
  if (!absolutePath.startsWith(PUBLIC_ROOT + path.sep)) throw notFound;
  const stat = await fs.stat(absolutePath).catch(() => null);
  if (!stat?.isFile()) throw notFound;

  return {
    absolutePath,
    originalName: attachment.originalName,
    mimeType: attachment.mimeType,
    sizeBytes: stat.size,
  };
}
