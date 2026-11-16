"use client";

import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  LuArrowLeft,
  LuCircleAlert,
  LuClock,
} from "react-icons/lu";

import { Button } from "@/components/common/button";
import { chipClassName } from "@/components/common/chip/chip-class";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { SelectInput } from "@/components/common/input";
import { DISPLAY_TIME_ZONE } from "@/config/date-time";
import { reportStatusClass, type ReportStatus } from "@/config/reportStatus";
import { formatDateTime } from "@/lib/date-time";
import { useSubmission } from "@/lib/feedback/use-submission";
import { useToast } from "@/lib/feedback/use-toast";
import { toHttpError } from "@/lib/http/error";
import { getErrorMessage } from "@/lib/i18n/error-message";
import { useAppSelector } from "@/store/hooks";

import {
  acceptErrorReport,
  completeErrorReport,
  createVendorTicket,
  deleteVendorTicket,
  dispatchErrorReport,
  listReportAssignees,
  updateErrorReport,
  updateVendorTicket,
} from "@/app/reports/[id]/_block/reportDetail/api/api";
import type {
  ReportAssignee,
  ReportDetail,
} from "@/app/reports/[id]/_block/reportDetail/api/types";
import { AttachmentList } from "@/app/reports/[id]/_block/reportDetail/comps/attachment-list";
import { ReportProgress } from "@/app/reports/[id]/_block/reportDetail/comps/report-progress";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

const outlineClass =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-md border border-input-border bg-surface px-6 py-3 text-base font-semibold hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

const cardClass =
  "flex flex-col gap-5 rounded-xl border border-divider bg-surface p-6 shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)]";

const textareaClass =
  "w-full min-w-0 resize-y rounded-md border border-input-border bg-surface px-4 py-3 text-base leading-6 text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring aria-invalid:border-danger";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

const LOCAL_INPUT_FORMAT = "YYYY-MM-DDTHH:mm";

/** API 時間轉為 `datetime-local` 欄位使用的格式（台北時間）。 */
function toLocalInput(value: string | null): string {
  return value ? dayjs(value).tz(DISPLAY_TIME_ZONE).format(LOCAL_INPUT_FORMAT) : "";
}

/** `datetime-local` 欄位值（台北時間）轉為含時區的 ISO 8601；空字串表示清空。 */
function toApiDateTime(value: string): string | null {
  return value ? dayjs.tz(value, LOCAL_INPUT_FORMAT, DISPLAY_TIME_ZONE).format() : null;
}

/** 轉原廠工單表單：建立或修改既有工單。 */
type VendorFormMode = "create" | "edit";

/** 派工對話框的候選人查詢結果。 */
type AssigneesState =
  | { status: "loading" }
  | { status: "success"; items: ReportAssignee[] }
  | { status: "error"; error: unknown };

export function ProcessingView({
  report,
  onReportChange,
  onReloadWithNotice,
}: {
  report: ReportDetail;
  /** 操作成功後，以 API 回傳的詳情更新整頁。 */
  onReportChange: (report: ReportDetail) => void;
  /** 資料已被他人變更時，重新取得詳情並在頁面顯示提示。 */
  onReloadWithNotice: (message: string) => void;
}) {
  const t = useTranslations("reports");
  const tc = useTranslations("common");
  const te = useTranslations("error");
  const toast = useToast();
  const submission = useSubmission();
  const authUser = useAppSelector((state) => state.auth.user);
  const userId = authUser?.id;
  const causeId = useId();
  const resultId = useId();
  const noteId = useId();
  const dispatcherNames = report.dispatchers?.map((user) => user.name) ?? [];
  const current: ReportStatus = report.status;
  const handler = report.accepter?.name ?? "";
  const dispatchDesc = report.dispatchDesc ?? null;
  const tracked = report.isTracked ?? false;
  const rejected = current === "processing" && report.rejectReason !== null;
  const overdue = report.isOverdue ?? false;
  // 輸入中的草稿；操作成功時頁面不重新掛載，其他區塊尚未儲存的輸入會保留。
  const [cause, setCause] = useState(report.issueReason ?? "");
  const [result, setResult] = useState(report.resolutionResult ?? "");
  const [note, setNote] = useState(report.internalReply ?? "");
  const [closeErr, setCloseErr] = useState(false);
  const [saved, setSaved] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignees, setAssignees] = useState<AssigneesState>({ status: "loading" });
  const assigneesRequest = useRef<AbortController | null>(null);
  const [pick, setPick] = useState("");
  const [assignNote, setAssignNote] = useState("");
  const [handoffDismissed, setHandoffDismissed] = useState(false);
  const vendor = report.vendorTicket ?? null;
  const [vendorForm, setVendorForm] = useState<VendorFormMode | null>(null);
  const [vendorDeleteOpen, setVendorDeleteOpen] = useState(false);
  const [vendorContent, setVendorContent] = useState("");
  const [vendorTime, setVendorTime] = useState("");
  const [vendorErr, setVendorErr] = useState(false);

  // 依登入者實際身分顯示可用操作（見 permissions.md）；權限仍以後端檢查為準。
  const isAdmin = authUser?.roleId === "admin";
  const isManager = authUser?.roleId === "manager";
  const isDispatcher =
    userId !== undefined && (report.dispatchers?.some((user) => user.id === userId) ?? false);
  const isAccepter = userId !== undefined && report.accepter?.id === userId;
  // 只有該專案接單人可受理（accept-error-report）。
  const canAccept = current === "pending" && isDispatcher;
  // 派工／改派：專案接單人或系統管理者，僅 processing（dispatch-error-report）。
  const canReassign = (isAdmin || isDispatcher) && current === "processing";
  // 處理回覆、結案、內部備註、追蹤與轉原廠工單：目前承接者或系統管理者。
  const canHandle = isAdmin || isAccepter;
  const editable = canHandle && current === "processing";
  const viewOnly = isManager
    ? t("detail.viewOnlyLead")
    : current !== "pending" && !canHandle
      ? t("detail.viewOnlyStaff", { name: handler || t("unassigned") })
      : "";
  // 交接提示給接手的人：自己是目前承接者、有派工說明，且最後一筆紀錄是派工。
  const handoff =
    !handoffDismissed &&
    current === "processing" &&
    isAccepter &&
    dispatchDesc !== null &&
    report.logs.at(-1)?.type === "dispatch";

  /** 狀態已被他人改變時重新載入；其他錯誤以 toast 顯示。 */
  function handleActionError(error: unknown) {
    if (toHttpError(error).code === "REPORT_STATUS_INVALID") {
      onReloadWithNotice(t("detail.statusChanged"));
      return;
    }
    toast.error(error);
  }

  async function accept() {
    try {
      const outcome = await submission.run(() => acceptErrorReport(report.id));
      if (outcome.status === "busy") return;
      toast.success(t("detail.acceptSuccess", { code: report.code }));
      onReportChange(outcome.value);
    } catch (error) {
      if (toHttpError(error).code === "REPORT_STATUS_INVALID") {
        onReloadWithNotice(t("detail.acceptTaken"));
        return;
      }
      toast.error(error);
    }
  }

  /** 送出更新類 API；成功時以回傳詳情更新整頁並回傳該詳情。 */
  async function runUpdate(
    operation: () => Promise<ReportDetail>,
  ): Promise<ReportDetail | undefined> {
    try {
      const outcome = await submission.run(operation);
      if (outcome.status === "busy") return;
      onReportChange(outcome.value);
      return outcome.value;
    } catch (error) {
      handleActionError(error);
    }
  }

  async function saveReply() {
    // 清空的欄位以 null 送出（update-error-report：null 表示清空）。
    const updated = await runUpdate(() =>
      updateErrorReport(report.id, {
        issueReason: cause.trim() || null,
        resolutionResult: result.trim() || null,
      }),
    );
    if (!updated) return;
    setCause(updated.issueReason ?? "");
    setResult(updated.resolutionResult ?? "");
    setSaved(true);
    setCloseErr(false);
  }

  async function saveNote() {
    const updated = await runUpdate(() =>
      updateErrorReport(report.id, { internalReply: note.trim() || null }),
    );
    if (!updated) return;
    setNote(updated.internalReply ?? "");
    toast.success(t("detail.notesSaved"));
  }

  async function toggleTracked() {
    const updated = await runUpdate(() =>
      updateErrorReport(report.id, { isTracked: !tracked }),
    );
    if (!updated) return;
    toast.success(updated.isTracked ? t("detail.trackOn") : t("detail.trackOff"));
  }

  async function closeTicket() {
    const issueReason = cause.trim();
    const resolutionResult = result.trim();
    if (!issueReason || !resolutionResult) {
      setCloseErr(true);
      return;
    }
    setCloseErr(false);
    const updated = await runUpdate(() =>
      completeErrorReport(report.id, { issueReason, resolutionResult }),
    );
    if (!updated) return;
    setCause(updated.issueReason ?? "");
    setResult(updated.resolutionResult ?? "");
    toast.success(t("detail.closeSuccess", { code: report.code }));
  }

  function openAssign() {
    setPick("");
    setAssignNote("");
    setAssignees({ status: "loading" });
    setAssignOpen(true);
    assigneesRequest.current?.abort();
    const controller = new AbortController();
    assigneesRequest.current = controller;
    listReportAssignees(report.id, controller.signal).then(
      (items) => {
        setAssignees({ status: "success", items });
        setPick(items[0]?.id ?? "");
      },
      (error: unknown) => {
        if (toHttpError(error).kind === "canceled") return;
        setAssignees({ status: "error", error });
      },
    );
  }

  function closeAssign() {
    assigneesRequest.current?.abort();
    assigneesRequest.current = null;
    setAssignOpen(false);
  }

  async function confirmAssign() {
    if (!pick) return;
    const desc = assignNote.trim();
    const assignee =
      assignees.status === "success" ? assignees.items.find((item) => item.id === pick) : undefined;
    try {
      // 沒填說明時不送 dispatchDesc，保留上一次的派工說明（dispatch-error-report）。
      const outcome = await submission.run(() =>
        dispatchErrorReport(report.id, desc ? { accepterId: pick, dispatchDesc: desc } : { accepterId: pick }),
      );
      if (outcome.status === "busy") return;
      closeAssign();
      toast.success(t("detail.dispatchSuccess", { name: assignee?.name ?? "" }));
      onReportChange(outcome.value);
    } catch (error) {
      if (toHttpError(error).code === "REPORT_STATUS_INVALID") {
        closeAssign();
        onReloadWithNotice(t("detail.statusChanged"));
        return;
      }
      toast.error(error);
    }
  }

  function openVendorForm(mode: VendorFormMode) {
    setVendorContent(mode === "edit" ? (vendor?.content ?? "") : "");
    setVendorTime(mode === "edit" ? toLocalInput(vendor?.completeTime ?? null) : "");
    setVendorErr(false);
    setVendorForm(mode);
  }

  /** 工單已被他人建立或刪除時重新載入；其餘錯誤沿用共用處理。 */
  function handleVendorError(error: unknown) {
    const code = toHttpError(error).code;
    if (code === "VENDOR_TICKET_EXISTS" || code === "VENDOR_TICKET_NOT_FOUND") {
      setVendorForm(null);
      onReloadWithNotice(t("detail.vendorChanged"));
      return;
    }
    handleActionError(error);
  }

  async function saveVendor() {
    const content = vendorContent.trim();
    if (!content) {
      setVendorErr(true);
      return;
    }
    const body = { content, completeTime: toApiDateTime(vendorTime) };
    const mode = vendorForm;
    try {
      const outcome = await submission.run(() =>
        mode === "edit"
          ? updateVendorTicket(report.id, body)
          : createVendorTicket(report.id, body),
      );
      if (outcome.status === "busy") return;
      setVendorForm(null);
      toast.success(mode === "edit" ? t("detail.vendorUpdated") : t("detail.vendorCreated"));
      onReportChange(outcome.value);
    } catch (error) {
      handleVendorError(error);
    }
  }

  async function removeVendor() {
    try {
      const outcome = await submission.run(() => deleteVendorTicket(report.id));
      if (outcome.status === "busy") return;
      toast.success(t("detail.vendorDeleted"));
      onReportChange(outcome.value);
    } catch (error) {
      handleVendorError(error);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link
          href="/reports/list"
          className={`inline-flex w-fit min-h-11 items-center gap-1.5 font-medium text-primary ${focusRing}`}
        >
          <LuArrowLeft className="size-4.5" aria-hidden="true" />
          {t("detail.backStaff")}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="m-0 text-[28px] leading-9 font-bold text-primary-900 mobile:text-[22px] mobile:leading-7">
            {report.code}
          </h1>
          <span className={`${chipClassName} h-7 px-3 text-sm ${reportStatusClass[current]}`}>
            {t(`status.${current}`)}
          </span>
          {current === "pending" && overdue && (
            <span className={`${chipClassName} h-7 bg-danger-bg px-3 text-sm font-semibold text-danger`}>
              {t("overdue")}
            </span>
          )}
          {tracked && (
            <span className={`${chipClassName} h-7 bg-info-bg px-3 text-sm font-semibold text-info`}>
              {t("tracked")}
            </span>
          )}
        </div>
      </div>

      {viewOnly && (
        <div role="status" className="flex items-center gap-3 rounded-lg bg-info-bg px-4 py-3 text-sm text-info">
          <LuCircleAlert className="size-5 shrink-0" />
          <span>{viewOnly}</span>
        </div>
      )}

      {current === "pending" && (
        <div className="flex flex-col gap-4 rounded-xl border border-primary bg-surface p-6 shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)]">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-warning-bg text-warning">
              <LuClock className="size-5.5" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
                {canAccept ? t("detail.acceptTitle") : t("detail.acceptWaitTitle")}
              </h2>
              <p className="m-0 text-sm leading-5 text-text-secondary">
                {canAccept
                  ? t("detail.acceptDesc")
                  : overdue
                    ? t("detail.acceptWaitOverdue")
                    : t("detail.acceptWaitDesc")}
              </p>
            </div>
          </div>
          {canAccept ? (
            <div className="flex justify-end">
              <Button onClick={() => void accept()} disabled={submission.isPending}>
                {t("detail.accept")}
              </Button>
            </div>
          ) : (
            <div className="rounded-lg bg-subtle px-4 py-3 text-sm text-text-secondary">
              {t("detail.waitDispatcher")}
            </div>
          )}
        </div>
      )}

      {rejected && (
        <div role="status" className="rounded-lg bg-warning-bg px-4 py-3 text-sm text-warning">
          {t("detail.staffRejected", { reason: report.rejectReason ?? "" })}
        </div>
      )}

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 grow basis-115 flex-col gap-6">
          <div className={cardClass}>
            <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
              {t("detail.progress")}
            </h2>
            <ReportProgress audience="staff" report={report} />
          </div>

          {current !== "pending" && (
            <>
              <div className={cardClass}>
                <div className="flex flex-col gap-1">
                  <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
                    {t("detail.reply")}
                  </h2>
                  <p className="m-0 text-sm text-text-secondary">
                    {t("detail.replyCustomerHint")}
                  </p>
                </div>
                {editable ? (
                  <div className="flex flex-col gap-4">
                    <label htmlFor={causeId} className="flex items-center gap-2 font-semibold">
                      {t("detail.cause")}
                      <span className="inline-flex h-5 items-center rounded-full bg-danger-bg px-2 text-xs font-medium text-danger">
                        {t("required")}
                      </span>
                    </label>
                    <textarea
                      id={causeId}
                      rows={3}
                      maxLength={500}
                      value={cause}
                      onChange={(event) => setCause(event.target.value)}
                      placeholder={t("detail.causePlaceholder")}
                      className={textareaClass}
                    />
                    <label htmlFor={resultId} className="flex items-center gap-2 font-semibold">
                      {t("detail.result")}
                      <span className="inline-flex h-5 items-center rounded-full bg-danger-bg px-2 text-xs font-medium text-danger">
                        {t("required")}
                      </span>
                    </label>
                    <textarea
                      id={resultId}
                      rows={3}
                      maxLength={500}
                      value={result}
                      onChange={(event) => setResult(event.target.value)}
                      placeholder={t("detail.resultPlaceholder")}
                      className={textareaClass}
                    />
                    <div className="flex flex-wrap items-center justify-end gap-3">
                      <span className={`min-w-0 grow basis-50 text-sm ${closeErr ? "text-danger" : "text-text-secondary"}`}>
                        {closeErr
                          ? t("detail.replyCloseError")
                          : saved
                            ? t("detail.replySaved")
                            : t("detail.replyHint")}
                      </span>
                      <button
                        type="button"
                        className={`${outlineClass} disabled:cursor-not-allowed disabled:opacity-60`}
                        onClick={() => void saveReply()}
                        disabled={submission.isPending}
                      >
                        {t("save")}
                      </button>
                      <Button onClick={() => void closeTicket()} disabled={submission.isPending}>
                        {t("detail.closeTicket")}
                      </Button>
                    </div>
                  </div>
                ) : cause || result || current === "completed" ? (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                      <h3 className="m-0 text-base font-semibold">{t("detail.cause")}</h3>
                      <p className="m-0 rounded-lg bg-subtle px-4 py-3 text-sm">
                        {cause || t("detail.notFilled")}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <h3 className="m-0 text-base font-semibold">{t("detail.result")}</h3>
                      <p className="m-0 rounded-lg bg-subtle px-4 py-3 text-sm">
                        {result || t("detail.notFilled")}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg bg-subtle px-4 py-6 text-center text-sm text-text-secondary">
                    {t("detail.emptyStaffProcessing")}
                  </div>
                )}
              </div>

              <div className={cardClass}>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
                    {t("detail.internalNotes")}
                  </h2>
                  <span className={`${chipClassName} bg-warning-bg text-warning`}>
                    {t("detail.hiddenFromCustomer")}
                  </span>
                </div>
                {handoff && (
                  <div role="status" className="flex items-center gap-3 rounded-lg bg-warning-bg px-4 py-3 text-sm text-warning">
                    <span className="flex-1">{t("detail.handoff")}</span>
                    <button
                      type="button"
                      className="min-h-9 rounded-md border border-warning px-3 text-sm font-semibold"
                      onClick={() => setHandoffDismissed(true)}
                    >
                      {t("detail.handoffAck")}
                    </button>
                  </div>
                )}
                {/* internal_reply 不限狀態；此卡片只在受理後顯示。 */}
                {canHandle ? (
                  <>
                    <label htmlFor={noteId} className="sr-only">
                      {t("detail.internalNotes")}
                    </label>
                    <textarea
                      id={noteId}
                      rows={4}
                      maxLength={1000}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder={t("detail.notesPlaceholder")}
                      className={textareaClass}
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        className={`${outlineClass} disabled:cursor-not-allowed disabled:opacity-60`}
                        onClick={() => void saveNote()}
                        disabled={submission.isPending}
                      >
                        {t("save")}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="m-0 whitespace-pre-wrap rounded-lg bg-subtle px-4 py-3 text-sm">
                    {note || t("detail.notFilled")}
                  </p>
                )}
              </div>

              {/* 已完成，或駁回後回到處理中但仍有既有工單時顯示（data-rules：駁回後可修改或刪除，不可新建）。 */}
              {(current === "completed" || vendor !== null) && (
                <div className={cardClass}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
                      {t("detail.vendor")}
                    </h2>
                    <span className={`${chipClassName} bg-warning-bg text-warning`}>
                      {t("detail.hiddenFromCustomer")}
                    </span>
                  </div>
                  <p className="m-0 text-sm text-text-secondary">
                    {current === "completed" ? t("detail.vendorHint") : t("detail.vendorBlocked")}
                  </p>
                  {/* is_tracked 與工單是否存在無關，只能在已完成時設定（update-error-report）。 */}
                  {current === "completed" && (
                    <div className="flex items-center justify-between gap-3 rounded-lg bg-subtle px-4 py-3">
                      <span className="flex flex-col">
                        <span className="font-semibold">{t("detail.vendorTrack")}</span>
                        <span className="text-xs text-text-secondary">
                          {t("detail.vendorTrackHint")}
                        </span>
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={tracked}
                        aria-label={t("detail.vendorTrackSwitch")}
                        disabled={!canHandle || submission.isPending}
                        onClick={() => void toggleTracked()}
                        className={`flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing} ${
                          tracked ? "bg-primary" : "bg-input-border"
                        }`}
                      >
                        <span
                          className={`size-6 rounded-full bg-surface ${
                            tracked ? "translate-x-5" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  )}
                  {canHandle && !vendor && !vendorForm && current === "completed" && (
                    <div>
                      <Button onClick={() => openVendorForm("create")}>
                        {t("detail.vendorCreate")}
                      </Button>
                    </div>
                  )}
                  {vendorForm && (
                    <div className="flex flex-col gap-4">
                      <label className="flex items-center gap-2 font-semibold">
                        {t("detail.vendorContent")}
                        <span className="inline-flex h-5 items-center rounded-full bg-danger-bg px-2 text-xs font-medium text-danger">
                          {t("required")}
                        </span>
                      </label>
                      <textarea
                        rows={3}
                        value={vendorContent}
                        aria-invalid={vendorErr}
                        onChange={(event) => {
                          setVendorContent(event.target.value);
                          setVendorErr(false);
                        }}
                        placeholder={t("detail.vendorContentPlaceholder")}
                        className={textareaClass}
                      />
                      {vendorErr && (
                        <span role="alert" className="text-sm text-danger">
                          {t("detail.vendorContentRequired")}
                        </span>
                      )}
                      <label className="flex max-w-80 flex-col gap-2 font-semibold">
                        <span className="flex items-center gap-2">
                          {t("detail.vendorTime")}
                          <span className="inline-flex h-5 items-center rounded-full bg-subtle px-2 text-xs font-medium text-text-secondary">
                            {t("optional")}
                          </span>
                        </span>
                        <input
                          type="datetime-local"
                          value={vendorTime}
                          onChange={(event) => setVendorTime(event.target.value)}
                          className="h-12 rounded-md border border-input-border px-4"
                        />
                      </label>
                      <div className="flex justify-end gap-3">
                        <button type="button" className={outlineClass} onClick={() => setVendorForm(null)}>
                          {t("cancel")}
                        </button>
                        <Button onClick={() => void saveVendor()} disabled={submission.isPending}>
                          {t("save")}
                        </Button>
                      </div>
                    </div>
                  )}
                  {vendor && !vendorForm && (
                    <div className="flex flex-col gap-4">
                      <dl className="m-0 flex flex-col gap-3.5 text-sm">
                        <div className="flex flex-col gap-0.5">
                          <dt className="text-text-secondary">{t("detail.vendorContent")}</dt>
                          <dd className="m-0 font-medium whitespace-pre-wrap">{vendor.content}</dd>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <dt className="text-text-secondary">{t("detail.vendorTime")}</dt>
                          <dd className="m-0 font-medium">
                            {vendor.completeTime
                              ? formatDateTime(vendor.completeTime)
                              : t("detail.vendorTimeEmpty")}
                          </dd>
                        </div>
                      </dl>
                      {canHandle && (
                        <div className="flex justify-end gap-3">
                          <button
                            type="button"
                            className={`${outlineClass} border-danger text-danger disabled:cursor-not-allowed disabled:opacity-60`}
                            onClick={() => setVendorDeleteOpen(true)}
                            disabled={submission.isPending}
                          >
                            {t("detail.vendorDelete")}
                          </button>
                          <button
                            type="button"
                            className={`${outlineClass} disabled:cursor-not-allowed disabled:opacity-60`}
                            onClick={() => openVendorForm("edit")}
                            disabled={submission.isPending}
                          >
                            {t("detail.vendorEdit")}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <aside
          aria-label={t("detail.info")}
          className="flex w-full max-w-90 min-w-0 grow basis-70 flex-col gap-6 mobile:max-w-none"
        >
          <div className={cardClass}>
            <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
              {t("detail.handler")}
            </h2>
            <div className="flex items-center gap-3">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-full font-bold ${
                  handler ? "bg-primary-200 text-subtle-text" : "bg-ivory text-text-secondary"
                }`}
              >
                {handler ? handler.slice(0, 1) : "–"}
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">{handler || t("unassigned")}</span>
                <span className="text-xs text-text-secondary">
                  {handler
                    ? dispatcherNames.includes(handler)
                      ? t("detail.handlerDispatcher")
                      : t("detail.handlerRole")
                    : t("detail.handlerPendingHint")}
                </span>
              </span>
            </div>
            {dispatchDesc && (
              <div className="flex flex-col gap-2 border-t border-divider pt-4">
                <span className="text-sm text-text-secondary">{t("detail.dispatchDesc")}</span>
                <p className="m-0 whitespace-pre-wrap text-sm leading-5">{dispatchDesc}</p>
              </div>
            )}
            {canReassign && (
              <div className="border-t border-divider pt-4">
                <button
                  type="button"
                  className={`${outlineClass} w-full`}
                  onClick={openAssign}
                >
                  {t("detail.assign")}
                </button>
              </div>
            )}
            {current === "processing" && !canReassign && !isManager && (
              <p className="m-0 border-t border-divider pt-3 text-xs text-text-secondary">
                {t("detail.assignHint")}
              </p>
            )}
          </div>

          <div className={cardClass}>
            <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
              {t("detail.info")}
            </h2>
            <dl className="m-0 flex flex-col gap-3.5 text-sm leading-5">
              <Info label={t("detail.fields.reporter")} value={report.reporter.name} />
              <Info label={t("detail.fields.company")} value={report.company.name} />
              <Info label={t("detail.fields.project")} value={report.project.name} />
              <Info
                label={t("detail.fields.equipment")}
                value={t("detail.equipmentValue", {
                  code: report.equipment.code,
                  name: report.equipment.name,
                  type: t(`type.${report.equipment.type}`),
                })}
              />
              <Info
                label={t("detail.fields.manager")}
                value={report.projectManager?.name ?? tc("emptyValue")}
              />
              <Info
                label={t("detail.fields.dispatcher")}
                value={dispatcherNames.join("、") || tc("emptyValue")}
              />
              <Info label={t("detail.fields.createdAt")} value={formatDateTime(report.createTime)} />
            </dl>
            <div className="flex flex-col gap-2 border-t border-divider pt-4">
              <span className="text-sm text-text-secondary">{t("detail.description")}</span>
              <p className="m-0 whitespace-pre-wrap text-sm leading-5">{report.content}</p>
              <AttachmentList attachments={report.attachments} />
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={vendorDeleteOpen}
        title={t("detail.vendorDeleteTitle")}
        description={t("detail.vendorDeleteDescription")}
        cancelLabel={t("cancel")}
        confirmLabel={t("detail.vendorDeleteConfirm")}
        confirmVariant="danger"
        onCancel={() => setVendorDeleteOpen(false)}
        onConfirm={() => {
          setVendorDeleteOpen(false);
          void removeVendor();
        }}
      />

      {assignOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="assign-title"
            className="flex w-full max-w-120 flex-col gap-5 overflow-y-auto rounded-xl bg-surface p-6"
          >
            <h2 id="assign-title" className="m-0 text-xl font-bold text-primary-900">
              {t("detail.assign")}
            </h2>
            <label className="flex flex-col gap-2 font-semibold">
              {t("detail.handler")}
              {assignees.status === "loading" ? (
                <span role="status" className="text-sm font-normal text-text-secondary">
                  {t("detail.assigneesLoading")}
                </span>
              ) : assignees.status === "error" ? (
                <span role="alert" className="text-sm font-normal text-danger">
                  {t("detail.assigneesFailed", {
                    message: getErrorMessage(te, toHttpError(assignees.error).code),
                  })}
                </span>
              ) : assignees.items.length === 0 ? (
                <span className="text-sm font-normal text-text-secondary">
                  {t("detail.assigneesEmpty")}
                </span>
              ) : (
                <SelectInput value={pick} onChange={(event) => setPick(event.target.value)}>
                  {assignees.items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {t("detail.assigneeOption", {
                        name: item.name,
                        type: t(`detail.memberType.${item.memberType}`),
                      })}
                    </option>
                  ))}
                </SelectInput>
              )}
              <span className="text-xs font-normal text-text-secondary">
                {t("detail.assignPeople")}
              </span>
            </label>
            <label className="flex flex-col gap-2 font-semibold">
              <span className="flex items-center gap-2">
                {t("detail.dispatchDesc")}
                <span className={`${chipClassName} bg-warning-bg text-warning`}>
                  {t("detail.hiddenFromCustomer")}
                </span>
              </span>
              <textarea
                rows={3}
                maxLength={300}
                value={assignNote}
                onChange={(event) => setAssignNote(event.target.value)}
                placeholder={t("detail.assignNotePlaceholder")}
                className={textareaClass}
              />
            </label>
            <div className="flex justify-end gap-3">
              <button type="button" className={outlineClass} onClick={closeAssign}>
                {t("cancel")}
              </button>
              <Button
                onClick={() => void confirmAssign()}
                disabled={!pick || submission.isPending}
              >
                {t("detail.confirm")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-text-secondary">{label}</dt>
      <dd className="m-0 font-medium">{value}</dd>
    </div>
  );
}
