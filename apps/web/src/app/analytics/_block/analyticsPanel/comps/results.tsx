import { useId } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { FiDownload } from "react-icons/fi";

import { SubmitButton } from "@/components/common/submit-button";
import { Table, type TableProps } from "@/components/common/table";
import { Panel } from "@/app/analytics/_block/analyticsPanel/comps/panel";
import { displayDate } from "@/app/analytics/_block/analyticsPanel/date-range";
import type {
  AppliedFilters,
  AnalyticsMetrics,
  AnalyticsOptions,
  AnalyticsRow,
} from "@/app/analytics/_block/analyticsPanel/types";

type ResultRow = AnalyticsRow & { isTotal?: boolean };

export function Results({
  data,
  filters,
  rows,
  total,
  exporting,
  exportFailed,
  onExport,
}: {
  data: AnalyticsOptions;
  filters: AppliedFilters;
  rows: readonly AnalyticsRow[];
  total: AnalyticsMetrics;
  exporting: boolean;
  exportFailed: boolean;
  onExport: () => void;
}) {
  const t = useTranslations("analytics");
  const tc = useTranslations("common");
  const format = useFormatter();
  const headingId = useId();
  const empty = tc("emptyValue");
  const values = (metrics: AnalyticsMetrics) => ({
    count: format.number(metrics.count),
    averageHours:
      metrics.averageHours === null
        ? empty
        : format.number(metrics.averageHours, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
    overdueCount: format.number(metrics.overdueCount),
  });
  const metricKeys = ["count", "averageHours", "overdueCount"] as const;
  const resultRows: ResultRow[] = rows.length
    ? [
        ...rows,
        { key: "__total__", label: t("total"), ...total, isTotal: true },
      ]
    : [];
  const columns: TableProps<ResultRow>["columns"] = [
    {
      key: "group",
      header: t(`groupColumn.${filters.groupBy}`),
      className: "max-w-72 wrap-break-word",
      render: (row) => (
        <span className={row.isTotal ? "font-bold" : "font-semibold"}>
          {row.label}
        </span>
      ),
    },
    ...metricKeys.map((key) => ({
      key,
      header: t(`metrics.${key}.label`),
      align: "right" as const,
      render: (row: ResultRow) => (
        <span
          className={`${row.isTotal ? "font-bold" : "font-medium"} ${key === "overdueCount" ? "text-danger" : "text-text-primary"}`}
        >
          {values(row)[key]}
        </span>
      ),
    })),
  ];
  const company = data.companies.find((item) => item.id === filters.companyId);
  const project = data.projects.find((item) => item.id === filters.projectId);
  const scope = [
    company?.name,
    project
      ? t("projectOption", { name: project.name, code: project.code })
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="flex min-w-0 flex-col gap-6"
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="grid grid-cols-3 gap-4 max-xl:grid-cols-2 mobile:grid-cols-1">
        {metricKeys.map((key) => (
          <Panel key={key} className="flex flex-col gap-1 px-5 py-4">
            <h2 className="m-0 text-sm font-medium text-text-secondary">
              {t(`metrics.${key}.label`)}
            </h2>
            <p
              className={`m-0 text-[28px] leading-9 font-bold tabular-nums ${key === "overdueCount" ? "text-danger" : "text-primary-900"}`}
            >
              {values(total)[key]}
            </p>
            <p className="m-0 text-xs leading-5 text-text-secondary">
              {t(`metrics.${key}.hint`)}
            </p>
          </Panel>
        ))}
      </div>

      <Panel labelledBy={headingId} className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-divider px-6 py-4 max-md:px-4">
          <div className="min-w-0 space-y-1">
            <h2
              id={headingId}
              className="m-0 text-xl leading-7 font-bold text-primary-900"
            >
              {t("resultTitle", { group: t(`grouping.${filters.groupBy}`) })}
            </h2>
            <p className="m-0 text-sm leading-6 text-text-secondary">
              {t("appliedPeriod", {
                start: displayDate(filters.startDate),
                end: displayDate(filters.endDate),
              })}
            </p>
            {scope && (
              <p className="m-0 text-sm leading-6 wrap-break-word text-text-secondary">
                {scope}
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-1 max-md:w-full max-md:items-stretch">
            <SubmitButton
              type="button"
              icon={<FiDownload />}
              isPending={exporting}
              pendingLabel={t("exporting")}
              onClick={onExport}
            >
              {t("export")}
            </SubmitButton>
            {exportFailed && <p role="alert">{t("exportFailed")}</p>}
          </div>
        </div>

        <div className="max-md:hidden *:[[role=region]]:rounded-none *:[[role=region]]:border-0 *:[[role=region]]:shadow-none">
          <Table
            columns={columns}
            data={resultRows}
            getRowKey={(row) => row.key}
            caption={t("tableCaption")}
            emptyMessage={t("empty")}
            tableClassName="min-w-160"
          />
        </div>
        <div className="hidden flex-col max-md:flex">
          {resultRows.length ? (
            resultRows.map((row) => (
              <div
                key={row.key}
                className={`min-w-0 border-b border-divider p-4 last:border-b-0 ${row.isTotal ? "bg-subtle font-bold" : ""}`}
              >
                <h3 className="m-0 mb-3 text-base font-semibold wrap-break-word text-primary-900">
                  {row.label}
                </h3>
                <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-3">
                  {metricKeys.map((key) => (
                    <div key={key} className="min-w-0">
                      <dt className="text-xs leading-5 text-text-secondary">
                        {t(`metrics.${key}.label`)}
                      </dt>
                      <dd
                        className={`m-0 text-base font-semibold tabular-nums ${key === "overdueCount" ? "text-danger" : "text-text-primary"}`}
                      >
                        {values(row)[key]}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))
          ) : (
            <p
              role="status"
              className="m-0 px-4 py-12 text-center text-sm text-text-secondary"
            >
              {t("empty")}
            </p>
          )}
        </div>
      </Panel>
    </div>
  );
}
