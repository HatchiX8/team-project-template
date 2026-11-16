"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  LuCircleAlert,
  LuCircleCheck,
  LuClock,
  LuMapPin,
  LuMessageSquare,
  LuPlus,
  LuRefreshCw,
} from "react-icons/lu";

import { Button } from "@/components/common/button";
import { chipClassName } from "@/components/common/chip/chip-class";
import { SelectInput, TextInput } from "@/components/common/input";
import { Pagination } from "@/components/common/pagination";
import { Table, type TableColumn } from "@/components/common/table";
import { reportStatusClass, type ReportStatus } from "@/config/reportStatus";
import { reportTypeClass } from "@/config/reportType";
import { formatDateTime } from "@/lib/date-time";
import { toHttpError } from "@/lib/http/error";
import { getErrorMessage } from "@/lib/i18n/error-message";

import {
  getReportSummary,
  listReports,
} from "@/app/reports/list/_block/reportsList/api/api";
import type {
  ListReportsQuery,
  ReportListItem,
} from "@/app/reports/list/_block/reportsList/api/types";
import {
  allCompanies,
  allProjects,
} from "@/app/reports/list/_block/reportsList/comps/preview-data";
import { useRemoteData } from "@/app/reports/list/_block/reportsList/comps/use-remote-data";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

const PAGE_SIZE = 10;
const KEYWORD_DELAY_MS = 300;
const RECENT_DAYS = 7;

type StatusFilter = "all" | ReportStatus;
export type StaffRole = "handler" | "manager" | "admin";

function initial(name: string) {
  return name ? name.slice(0, 1) : "–";
}

export function StaffList({ role }: { role: StaffRole }) {
  const t = useTranslations("reports");
  const tp = useTranslations("common.pagination");
  const te = useTranslations("error");
  const router = useRouter();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [keyword, setKeyword] = useState("");
  // TODO: 公司與專案篩選尚無選項 API，暫不送出 companyId／projectId。
  const [company, setCompany] = useState("");
  const [project, setProject] = useState("");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [onlyTracked, setOnlyTracked] = useState(false);
  // 按下「近 7 天」當下的時間下限；未啟用為 null。
  const [createdFrom, setCreatedFrom] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  // 輸入停止一段時間後才套用關鍵字並回到第 1 頁，避免每個字都送出請求。
  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(query.trim());
      setPage(1);
    }, KEYWORD_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const loadList = useCallback(
    (signal: AbortSignal) => {
      const params: ListReportsQuery = { page, pageSize: PAGE_SIZE };
      if (filter !== "all") params.status = filter;
      if (keyword) params.keyword = keyword;
      if (onlyOverdue) params.overdue = true;
      if (onlyTracked) params.tracked = true;
      if (createdFrom) params.createdFrom = createdFrom;
      return listReports(params, signal);
    },
    [page, filter, keyword, onlyOverdue, onlyTracked, createdFrom],
  );
  const list = useRemoteData(loadList);
  const summary = useRemoteData(getReportSummary);

  const rows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const counts = list.data?.statusCounts;
  const pageStart = (page - 1) * PAGE_SIZE;
  const emptyMessage = list.error
    ? getErrorMessage(te, toHttpError(list.error).code)
    : t("list.empty");

  function resetPage() {
    setPage(1);
  }

  const columns: [
    TableColumn<ReportListItem>,
    ...TableColumn<ReportListItem>[],
  ] = [
    {
      key: "code",
      header: t("list.columns.code"),
      className: "w-40",
      render: (row) => (
        <Link
          href={`/reports/${row.id}`}
          className="relative font-medium text-primary hover:underline"
          aria-label={t("list.handleDetail", { code: row.code })}
        >
          {row.code}
        </Link>
      ),
    },
    {
      key: "content",
      header: t("list.columns.content"),
      render: (row) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-medium">{row.content}</span>
          <span className="text-xs text-text-secondary">
            {t("list.reporterMeta", {
              name: row.reporter.name,
              equipment: row.equipment.code,
            })}
          </span>
        </div>
      ),
    },
    {
      key: "company",
      header: t("list.columns.company"),
      render: (row) => <span className="truncate">{row.company?.name}</span>,
    },
    {
      key: "project",
      header: t("list.columns.project"),
      render: (row) => <span className="truncate">{row.project.name}</span>,
    },
    {
      key: "type",
      header: t("list.columns.type"),
      render: (row) => (
        <span
          className={`${chipClassName} ${reportTypeClass[row.equipment.type]}`}
        >
          {t(`type.${row.equipment.type}`)}
        </span>
      ),
    },
    {
      key: "status",
      header: t("list.columns.status"),
      render: (row) => (
        <div className="flex flex-col items-start gap-1">
          <span className={`${chipClassName} ${reportStatusClass[row.status]}`}>
            {t(`status.${row.status}`)}
          </span>
          {row.isOverdue && (
            <span
              className={`${chipClassName} h-5 bg-danger-bg text-[11px] font-semibold text-danger`}
            >
              {t("overdue")}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "handler",
      header: t("list.columns.handler"),
      render: (row) => {
        const name = row.accepter?.name ?? "";
        return (
          <span className="flex min-w-0 items-center gap-2">
            <span
              className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                name
                  ? "bg-primary-200 text-subtle-text"
                  : "bg-ivory text-text-secondary"
              }`}
            >
              {initial(name)}
            </span>
            <span className={`truncate ${name ? "" : "text-text-secondary"}`}>
              {name || t("unassigned")}
            </span>
          </span>
        );
      },
    },
    {
      key: "createdAt",
      header: t("list.columns.createdAt"),
      render: (row) => (
        <span className="whitespace-nowrap text-text-secondary">
          {formatDateTime(row.createTime)}
        </span>
      ),
    },
  ];

  const tabs: { key: StatusFilter; label: string; count?: number }[] = [
    { key: "all", label: t("list.tabAll"), count: counts?.all },
    { key: "pending", label: t("status.pending"), count: counts?.pending },
    {
      key: "processing",
      label: t("status.processing"),
      count: counts?.processing,
    },
    {
      key: "completed",
      label: t("status.completed"),
      count: counts?.completed,
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="m-0 text-[28px] leading-9 font-bold text-primary-900 mobile:text-[22px] mobile:leading-7">
          {t("list.staffTitle")}
        </h1>
        {role === "admin" && (
          <Button icon={<LuPlus />} onClick={() => router.push("/reports/new")}>
            {t("list.create")}
          </Button>
        )}
      </div>

      {summary.error !== undefined && (
        <p role="alert" className="m-0 text-sm text-danger">
          {t("list.summaryError", {
            message: getErrorMessage(te, toHttpError(summary.error).code),
          })}
        </p>
      )}

      {/* 統計卡不受列表篩選影響；第一版不提供與前一日比較的增減值。 */}
      <div className="flex flex-wrap gap-4">
        <StatCard
          icon={<LuClock />}
          iconClass="bg-warning-bg text-warning"
          label={t("list.stats.pending")}
          value={summary.data?.pending}
        />
        <StatCard
          icon={<LuRefreshCw />}
          iconClass="bg-info-bg text-info"
          label={t("list.stats.processing")}
          value={summary.data?.processing}
        />
        <StatCard
          icon={<LuMessageSquare />}
          iconClass="bg-primary-100 text-subtle-text"
          label={t("list.stats.rejected")}
          value={summary.data?.rejected}
          hint={t("list.stats.rejectedHint")}
        />
        <button
          type="button"
          aria-pressed={onlyOverdue}
          onClick={() => {
            setOnlyOverdue((value) => !value);
            resetPage();
          }}
          className={`flex min-w-0 grow shrink basis-37.5 cursor-pointer items-center gap-4 rounded-xl bg-surface p-4.5 text-left shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)] ${focusRing} ${
            onlyOverdue ? "border-2 border-danger" : "border border-divider"
          }`}
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-danger-bg text-danger mobile:hidden">
            <LuCircleAlert className="size-5.5" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm leading-5 text-text-secondary">
              {t("overdue")}
            </span>
            <span className="text-[28px] leading-9 font-bold text-danger">
              {summary.data?.overdue ?? t("list.statEmpty")}
            </span>
            <span className="text-xs text-text-secondary">
              {t("list.stats.overdueHint")}
            </span>
          </span>
        </button>
        <StatCard
          icon={<LuCircleCheck />}
          iconClass="bg-success-bg text-success"
          label={t("list.stats.completedToday")}
          value={summary.data?.completedToday}
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-divider bg-surface shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)]">
        <div
          role="tablist"
          aria-label={t("list.tabsLabel")}
          className="flex gap-6 overflow-x-auto border-b border-divider px-5"
        >
          {tabs.map((tab) => {
            const selected = tab.key === filter;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setFilter(tab.key);
                  resetPage();
                }}
                className={`h-13 shrink-0 cursor-pointer border-b-2 bg-transparent text-sm whitespace-nowrap ${focusRing} ${
                  selected
                    ? "border-primary font-bold text-subtle-text"
                    : "border-transparent font-medium text-text-secondary hover:text-subtle-text"
                }`}
              >
                {tab.label}{" "}
                <span className="font-medium text-text-secondary">
                  {tab.count ?? t("list.statEmpty")}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 p-4">
          <label className="relative block min-w-0 grow shrink basis-65">
            <span className="sr-only">{t("list.search")}</span>
            <TextInput
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("list.searchPlaceholderStaff")}
              aria-label={t("list.search")}
            />
          </label>
          <SelectInput
            aria-label={t("list.company")}
            value={company}
            onChange={(event) => setCompany(event.target.value)}
            className="max-w-50 min-w-0 grow shrink basis-37.5"
          >
            <option value="">{t("list.allCompanies")}</option>
            {allCompanies.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </SelectInput>
          <SelectInput
            aria-label={t("list.project")}
            value={project}
            onChange={(event) => setProject(event.target.value)}
            className="max-w-42.5 min-w-0 grow shrink basis-32.5"
          >
            <option value="">{t("list.allProjects")}</option>
            {allProjects.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </SelectInput>
          <button
            type="button"
            aria-pressed={onlyTracked}
            onClick={() => {
              setOnlyTracked((value) => !value);
              resetPage();
            }}
            className={`flex min-h-12 shrink-0 cursor-pointer items-center gap-2 rounded-md px-4 font-semibold ${focusRing} ${
              onlyTracked
                ? "border-2 border-primary bg-primary-100 text-subtle-text"
                : "border border-input-border bg-surface"
            }`}
          >
            <LuMapPin className="size-4.5" />
            {t("tracked")}
          </button>
          <button
            type="button"
            aria-pressed={createdFrom !== null}
            onClick={() => {
              setCreatedFrom((value) =>
                value === null
                  ? new Date(
                      Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000,
                    ).toISOString()
                  : null,
              );
              resetPage();
            }}
            className={`flex min-h-12 shrink-0 cursor-pointer items-center gap-2 rounded-md px-4 font-semibold whitespace-nowrap ${focusRing} ${
              createdFrom !== null
                ? "border-2 border-primary bg-primary-100 text-subtle-text"
                : "border border-input-border bg-surface"
            }`}
          >
            {t("list.recentDays")}
          </button>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setKeyword("");
              setCompany("");
              setProject("");
              setFilter("all");
              setOnlyOverdue(false);
              setOnlyTracked(false);
              setCreatedFrom(null);
              resetPage();
            }}
            className={`min-h-12 cursor-pointer rounded-md px-6 font-semibold text-primary hover:bg-subtle ${focusRing}`}
          >
            {t("list.clearFilters")}
          </button>
        </div>

        <div className="mobile:hidden">
          <Table
            columns={columns}
            data={rows}
            getRowKey={(row) => row.id}
            caption={t("list.captionStaff")}
            emptyMessage={emptyMessage}
            loadingContent={list.isLoading ? t("list.loading") : undefined}
            className="rounded-none border-0 shadow-none"
            tableClassName="min-w-290"
          />
        </div>

        <div
          aria-busy={list.isLoading}
          className="hidden flex-col border-t border-divider mobile:flex"
        >
          {list.isLoading || rows.length === 0 ? (
            <p className="m-0 px-4 py-12 text-center text-text-secondary">
              {list.isLoading ? t("list.loading") : emptyMessage}
            </p>
          ) : (
            rows.map((row) => {
              const name = row.accepter?.name ?? "";
              return (
                <Link
                  key={row.id}
                  href={`/reports/${row.id}`}
                  className="flex flex-col gap-2.5 border-b border-divider p-4"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-primary">
                      {row.code}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      {row.isOverdue && (
                        <span
                          className={`${chipClassName} h-5 bg-danger-bg text-[11px] font-semibold text-danger`}
                        >
                          {t("overdue")}
                        </span>
                      )}
                      <span
                        className={`${chipClassName} ${reportStatusClass[row.status]}`}
                      >
                        {t(`status.${row.status}`)}
                      </span>
                    </span>
                  </span>
                  <span className="truncate text-base leading-6 font-medium">
                    {row.content}
                  </span>
                  <span className="text-xs text-text-secondary">
                    {row.company?.name}・{row.project.name}・{row.reporter.name}
                    ・{row.equipment.code}
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <span
                      className={`${chipClassName} ${reportTypeClass[row.equipment.type]}`}
                    >
                      {t(`type.${row.equipment.type}`)}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-text-secondary">
                      <span
                        className={`flex size-6 items-center justify-center rounded-full text-[11px] font-bold ${
                          name
                            ? "bg-primary-200 text-subtle-text"
                            : "bg-ivory text-text-secondary"
                        }`}
                      >
                        {initial(name)}
                      </span>
                      <span>
                        {name || t("unassigned")}・
                        {formatDateTime(row.createTime)}
                      </span>
                    </span>
                  </span>
                </Link>
              );
            })
          )}
        </div>

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          onPageChange={setPage}
          showPageSize={false}
          labels={{
            summary: t("list.footer", {
              from: rows.length === 0 ? 0 : pageStart + 1,
              to: pageStart + rows.length,
              total,
            }),
            navigation: tp("label"),
            previous: tp("previous"),
            next: tp("next"),
            page: (number) => tp("page", { page: number }),
            pageSize: tp("pageSize"),
          }}
        />
      </div>
    </div>
  );
}

function StatCard({
  icon,
  iconClass,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  iconClass: string;
  label: string;
  value: number | undefined;
  hint?: string;
}) {
  const t = useTranslations("reports");
  return (
    <div className="flex min-w-0 grow shrink basis-37.5 items-center gap-4 rounded-xl border border-divider bg-surface p-4.5 shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)]">
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-full mobile:hidden ${iconClass}`}
      >
        <span className="[&>svg]:size-5.5">{icon}</span>
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm leading-5 text-text-secondary">{label}</span>
        <span className="text-[28px] leading-9 font-bold">
          {value ?? t("list.statEmpty")}
        </span>
        {hint ? (
          <span className="text-xs text-text-secondary">{hint}</span>
        ) : null}
      </span>
    </div>
  );
}
