import { useTranslations } from "next-intl";

import { ProgressSteps } from "@/app/reports/[id]/_block/reportDetail/comps/progress-steps";
import type {
  ReportDetail,
  ReportLog,
  ReportLogType,
} from "@/app/reports/[id]/_block/reportDetail/api/types";
import { formatDateTime } from "@/lib/date-time";

type Audience = "customer" | "staff";

const customerLogText: Partial<Record<ReportLogType, string>> = {
  create: "detail.logCreated",
  accept: "detail.logAccepted",
  complete: "detail.logClosed",
  reject: "detail.logRejected",
};

const staffLogText: Record<ReportLogType, string> = {
  create: "detail.logCreatedBy",
  accept: "detail.logAcceptedBy",
  dispatch: "detail.logDispatchedTo",
  complete: "detail.logClosedBy",
  reject: "detail.logRejectedBy",
};

function firstLog(logs: ReportLog[], type: ReportLogType) {
  return logs.find((log) => log.type === type);
}

/** 處理進度卡片內容：三段步驟與處理紀錄，皆依 get-error-report 的 `status`、`logs` 顯示。 */
export function ReportProgress({
  audience,
  report,
}: {
  audience: Audience;
  report: ReportDetail;
}) {
  const t = useTranslations("reports");
  const { logs } = report;
  const created = firstLog(logs, "create");
  const accepted = firstLog(logs, "accept");
  const isStaff = audience === "staff";

  const handler = report.accepter?.name;
  const descriptions = isStaff
    ? ([
        t("detail.stepReporter", { name: report.reporter.name }),
        accepted?.user && handler
          ? t("detail.stepHandler", { dispatcher: accepted.user.name, handler })
          : "",
        t("detail.stepResolved"),
      ] as const)
    : ([
        t("detail.stepReceived"),
        t("detail.stepAccepted"),
        t("detail.stepClosed"),
      ] as const);

  const items = logs
    .map((log, index) => {
      const key = isStaff ? staffLogText[log.type] : customerLogText[log.type];
      if (!key) return null;
      return {
        key: `${index}-${log.type}`,
        text: t(key, { name: log.user?.name ?? "" }),
        time: formatDateTime(log.createTime),
      };
    })
    .filter((item) => item !== null)
    .reverse();

  return (
    <>
      <ProgressSteps
        stage={report.status}
        times={[
          formatDateTime(created?.createTime),
          formatDateTime(accepted?.createTime),
          // 完成時間：駁回後會被清空，步驟也會回到處理中。
          formatDateTime(report.completeTime),
        ]}
        descriptions={descriptions}
      />
      <div className="flex flex-col gap-3 border-t border-divider pt-4">
        <h3 className="m-0 text-base font-semibold">{t("detail.logs")}</h3>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {items.map((item) => (
            <li key={item.key} className="flex gap-3 text-sm leading-5">
              <span
                aria-hidden="true"
                className="mt-1.5 size-2 shrink-0 rounded-full bg-primary-600"
              />
              <span className="min-w-0 flex-1">{item.text}</span>
              <span className="shrink-0 text-text-secondary">{item.time}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
