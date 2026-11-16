"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { LuArrowLeft } from "react-icons/lu";

import { chipClassName } from "@/components/common/chip/chip-class";
import { reportStatusClass, type ReportStatus } from "@/config/reportStatus";
import { RejectDialog } from "@/features/reportRejectDialog";
import { formatDateTime } from "@/lib/date-time";
import { useSubmission } from "@/lib/feedback/use-submission";
import { useToast } from "@/lib/feedback/use-toast";
import { toHttpError } from "@/lib/http/error";
import { getErrorMessage } from "@/lib/i18n/error-message";

import { rejectErrorReport } from "@/app/reports/[id]/_block/reportDetail/api/api";
import type { ReportDetail } from "@/app/reports/[id]/_block/reportDetail/api/types";
import { AttachmentList } from "@/app/reports/[id]/_block/reportDetail/comps/attachment-list";
import { ReportProgress } from "@/app/reports/[id]/_block/reportDetail/comps/report-progress";

const HOUR_MS = 60 * 60 * 1000;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

const outlineClass =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-md border border-input-border bg-surface px-6 py-3 text-base font-semibold hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

const cardClass =
  "flex flex-col gap-5 rounded-xl border border-divider bg-surface p-6 shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)]";

/** 駁回失敗時代表可駁回資訊已過時的錯誤碼；重新載入讓畫面以後端為準。 */
const REJECT_STALE_CODES = new Set([
  "REPORT_STATUS_INVALID",
  "REJECT_QUOTA_EXHAUSTED",
  "REJECT_WINDOW_EXPIRED",
]);

export function CustomerView({
  report,
  loadedAt,
  onReportChange,
  onReloadWithNotice,
}: {
  report: ReportDetail;
  loadedAt: number;
  /** 操作成功後，以 API 回傳的詳情更新整頁。 */
  onReportChange: (report: ReportDetail) => void;
  /** 資料已過時時，重新取得詳情並在頁面顯示提示。 */
  onReloadWithNotice: (message: string) => void;
}) {
  const t = useTranslations("reports");
  const te = useTranslations("error");
  const toast = useToast();
  const submission = useSubmission();
  const current: ReportStatus = report.status;
  const rejected = current === "processing" && report.rejectReason !== null;
  const [rejectOpen, setRejectOpen] = useState(false);
  const canReject = current === "completed" && report.canReject;
  const hasReply = current === "completed";
  const rejectHours = report.rejectDeadline
    ? Math.max(1, Math.ceil((new Date(report.rejectDeadline).getTime() - loadedAt) / HOUR_MS))
    : 0;

  async function confirmReject(reason: string) {
    setRejectOpen(false);
    try {
      const outcome = await submission.run(() => rejectErrorReport(report.id, reason));
      if (outcome.status === "busy") return;
      toast.success(t("list.rejectSuccess", { code: report.code }));
      onReportChange(outcome.value);
    } catch (error) {
      const code = toHttpError(error).code;
      if (code && REJECT_STALE_CODES.has(code)) {
        onReloadWithNotice(getErrorMessage(te, code));
        return;
      }
      toast.error(error);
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
          {t("detail.backCustomer")}
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="m-0 text-[28px] leading-9 font-bold text-primary-900 mobile:text-[22px] mobile:leading-7">
            {report.code}
          </h1>
          <span className={`${chipClassName} h-7 px-3 text-sm ${reportStatusClass[current]}`}>
            {t(`status.${current}`)}
          </span>
        </div>
      </div>

      {rejected && (
        <div role="status" className="rounded-lg bg-warning-bg px-4 py-3 text-sm text-warning">
          {t("detail.customerRejected")}
        </div>
      )}

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 grow basis-115 flex-col gap-6">
          <div className={cardClass}>
            <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
              {t("detail.progress")}
            </h2>
            <ReportProgress audience="customer" report={report} />
          </div>

          <div className={cardClass}>
            <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
              {t("detail.reply")}
            </h2>
            {hasReply ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <h3 className="m-0 text-base font-semibold">{t("detail.cause")}</h3>
                  <p className="m-0 rounded-lg bg-subtle px-4 py-3 text-sm leading-5">
                    {report.issueReason}
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h3 className="m-0 text-base font-semibold">{t("detail.result")}</h3>
                  <p className="m-0 rounded-lg bg-subtle px-4 py-3 text-sm leading-5">
                    {report.resolutionResult}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg bg-subtle px-4 py-6 text-center text-sm text-text-secondary">
                {rejected
                  ? t("detail.emptyRejected")
                  : current === "pending"
                    ? t("detail.emptyPending")
                    : t("detail.emptyProcessing")}
              </div>
            )}
            {current === "completed" && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
                <span className="min-w-0 grow basis-55 text-sm text-text-secondary">
                  {canReject
                    ? t("detail.closedCanReject", { hours: rejectHours })
                    : t("detail.closedDone")}
                </span>
                {canReject && (
                  <button
                    type="button"
                    className={`${outlineClass} disabled:cursor-not-allowed disabled:opacity-60`}
                    onClick={() => setRejectOpen(true)}
                    disabled={submission.isPending}
                  >
                    {t("detail.rejectAction")}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <aside
          aria-label={t("detail.info")}
          className="flex w-full max-w-90 min-w-0 grow basis-70 flex-col gap-4 rounded-xl border border-divider bg-surface p-6 shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)] mobile:max-w-none"
        >
          <h2 className="m-0 text-xl leading-7 font-bold text-primary-900">
            {t("detail.info")}
          </h2>
          <dl className="m-0 flex flex-col gap-3.5 text-sm leading-5">
            <Info label={t("detail.fields.project")} value={report.project.name} />
            <Info
              label={t("detail.fields.equipment")}
              value={t("detail.equipmentValue", {
                code: report.equipment.code,
                name: report.equipment.name,
                type: t(`type.${report.equipment.type}`),
              })}
            />
            <Info label={t("detail.fields.reporter")} value={report.reporter.name} />
            <Info label={t("detail.fields.createdAt")} value={formatDateTime(report.createTime)} />
          </dl>
          <div className="flex flex-col gap-2 border-t border-divider pt-4">
            <span className="text-sm text-text-secondary">{t("detail.description")}</span>
            <p className="m-0 whitespace-pre-wrap text-sm leading-5">{report.content}</p>
            <AttachmentList attachments={report.attachments} />
          </div>
        </aside>
      </div>

      <RejectDialog
        open={rejectOpen}
        code={report.code}
        onClose={() => setRejectOpen(false)}
        onConfirm={(reason) => void confirmReject(reason)}
      />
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
