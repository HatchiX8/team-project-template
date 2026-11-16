"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { LuPlus } from "react-icons/lu";

import { Button } from "@/components/common/button";
import { chipClassName } from "@/components/common/chip/chip-class";
import { SelectInput, TextInput } from "@/components/common/input";
import { Pagination } from "@/components/common/pagination";
import { Table, type TableColumn } from "@/components/common/table";
import { reportStatusClass, type ReportStatus } from "@/config/reportStatus";
import { reportTypeClass, type ReportType } from "@/config/reportType";
import { formatDateTime } from "@/lib/date-time";
import { useSubmission } from "@/lib/feedback/use-submission";
import { useToast } from "@/lib/feedback/use-toast";
import { toHttpError } from "@/lib/http/error";
import { getErrorMessage } from "@/lib/i18n/error-message";

import { RejectDialog } from "@/features/reportRejectDialog";

import {
  listReports,
  rejectReport,
} from "@/app/reports/list/_block/reportsList/api/api";
import type {
  ListReportsQuery,
  ReportListItem,
} from "@/app/reports/list/_block/reportsList/api/types";
import { allProjects } from "@/app/reports/list/_block/reportsList/comps/preview-data";
import { useRemoteData } from "@/app/reports/list/_block/reportsList/comps/use-remote-data";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

const outlineClass =
  "inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md border border-input-border bg-surface px-4 text-sm font-semibold hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-60";

const PAGE_SIZE = 10;
const KEYWORD_DELAY_MS = 300;
const HOUR_MS = 60 * 60 * 1000;

type StatusFilter = "all" | ReportStatus;
type Scope = "mine" | "company";
type RejectTarget = { id: string; code: string };

export function CustomerList() {
  const t = useTranslations("reports");
  const tp = useTranslations("common.pagination");
  const te = useTranslations("error");
  const router = useRouter();
  const toast = useToast();
  const submission = useSubmission();
  const [scope, setScope] = useState<Scope>("mine");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [keyword, setKeyword] = useState("");
  // TODO: 專案篩選尚無選項 API，暫不送出 projectId。
  const [project, setProject] = useState("");
  const [type, setType] = useState<"" | ReportType>("");
  const [rejectTarget, setRejectTarget] = useState<RejectTarget | null>(null);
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
    async (signal: AbortSignal) => {
      const base: Omit<ListReportsQuery, "page" | "pageSize" | "scope"> = {};
      if (keyword) base.keyword = keyword;
      if (type) base.equipmentType = type;
      const other: Scope = scope === "mine" ? "company" : "mine";
      // 檢視範圍按鈕要顯示兩邊的數量；另一個範圍只取 statusCounts，套用相同條件但不分狀態。
      const [current, otherScope] = await Promise.all([
        listReports(
          {
            ...base,
            scope,
            page,
            pageSize: PAGE_SIZE,
            ...(filter === "all" ? {} : { status: filter }),
          },
          signal,
        ),
        listReports({ ...base, scope: other, page: 1, pageSize: 1 }, signal),
      ]);
      // 駁回期限的剩餘時數以取得資料的時間計算。
      return {
        current,
        otherScopeTotal: otherScope.statusCounts.all,
        loadedAt: Date.now(),
      };
    },
    [scope, filter, keyword, type, page],
  );
  const list = useRemoteData(loadList);

  const rows = list.data?.current.items ?? [];
  const total = list.data?.current.total ?? 0;
  const counts = list.data?.current.statusCounts;
  const emptyMessage = list.error
    ? getErrorMessage(te, toHttpError(list.error).code)
    : t("list.empty");

  function noteOf(item: ReportListItem): string {
    if (item.isRejected && item.status !== "completed")
      return t("list.rejectedNote");
    if (item.status !== "completed" || !list.data) return "";
    const remainMs = item.rejectDeadline
      ? new Date(item.rejectDeadline).getTime() - list.data.loadedAt
      : 0;
    if (!item.isMine) return remainMs > 0 ? t("list.rejectOthers") : "";
    if (item.canReject) {
      return t("list.rejectRemain", {
        hours: Math.max(1, Math.ceil(remainMs / HOUR_MS)),
      });
    }
    // 還在期限內卻不能駁回，代表駁回次數已用完。
    return remainMs > 0 ? t("list.rejectUsed") : t("list.rejectExpired");
  }

  async function confirmReject(reason: string) {
    const target = rejectTarget;
    if (!target) return;
    setRejectTarget(null);
    try {
      const result = await submission.run(() =>
        rejectReport(target.id, reason),
      );
      if (result.status === "busy") return;
      toast.success(t("list.rejectSuccess", { code: target.code }));
    } catch (error) {
      toast.error(error);
    }
    // 成功或失敗都重新查詢，讓狀態與可駁回資訊以後端為準。
    list.reload();
  }

  function rejectButton(row: ReportListItem) {
    return (
      <button
        type="button"
        className={outlineClass}
        disabled={submission.isPending}
        onClick={() => setRejectTarget({ id: row.id, code: row.code })}
      >
        {t("list.reject")}
      </button>
    );
  }

  const columns: [
    TableColumn<ReportListItem>,
    ...TableColumn<ReportListItem>[],
  ] = [
    {
      key: "code",
      header: t("list.columns.code"),
      render: (row) => (
        <Link
          href={`/reports/${row.id}`}
          className="font-semibold whitespace-nowrap text-primary hover:underline"
          aria-label={t("list.openDetail", { code: row.code })}
        >
          {row.code}
        </Link>
      ),
    },
    {
      key: "content",
      header: t("list.columns.content"),
      render: (row) => <span className="truncate">{row.content}</span>,
    },
    {
      key: "reporter",
      header: t("list.columns.reporter"),
      render: (row) => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="truncate">{row.reporter.name}</span>
          {row.isMine && (
            <span
              className={`${chipClassName} h-5 bg-primary-100 font-semibold text-subtle-text`}
            >
              {t("me")}
            </span>
          )}
        </span>
      ),
    },
    {
      key: "project",
      header: t("list.columns.project"),
      render: (row) => (
        <span className="truncate text-text-secondary">{row.project.name}</span>
      ),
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
        <span className={`${chipClassName} ${reportStatusClass[row.status]}`}>
          {t(`status.${row.status}`)}
        </span>
      ),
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
    {
      key: "actions",
      header: t("list.columns.actions"),
      render: (row) => (
        <span className="flex flex-col items-start gap-1">
          {row.canReject && rejectButton(row)}
          <span className="text-xs leading-4 text-text-secondary">
            {noteOf(row)}
          </span>
        </span>
      ),
    },
  ];

  const scopeTotals: Record<Scope, number | undefined> = {
    mine:
      list.data && (scope === "mine" ? counts?.all : list.data.otherScopeTotal),
    company:
      list.data &&
      (scope === "company" ? counts?.all : list.data.otherScopeTotal),
  };

  const tabs: { key: StatusFilter; count?: number }[] = [
    { key: "all", count: counts?.all },
    { key: "pending", count: counts?.pending },
    { key: "processing", count: counts?.processing },
    { key: "completed", count: counts?.completed },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 mobile:flex-col mobile:items-stretch">
        <div className="flex flex-col gap-1.5">
          <h1 className="m-0 text-[28px] leading-9 font-bold text-primary-900 mobile:text-[22px] mobile:leading-7">
            {t("list.customerTitle")}
          </h1>
          <p className="m-0 leading-6 text-text-secondary">
            {t("list.customerDescription")}
          </p>
        </div>
        <Button
          icon={<LuPlus />}
          className="mobile:w-full"
          onClick={() => router.push("/reports/new")}
        >
          {t("list.create")}
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-divider bg-surface shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)]">
        <div
          role="group"
          aria-label={t("list.scopeLabel")}
          className="flex flex-wrap items-center gap-3 border-b border-divider px-5 py-4"
        >
          <div className="inline-flex gap-1 rounded-lg bg-subtle p-1">
            {(["mine", "company"] as const).map((key) => {
              const selected = key === scope;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setScope(key);
                    setFilter("all");
                    setPage(1);
                  }}
                  className={`min-h-10 cursor-pointer rounded-md px-4 text-sm whitespace-nowrap ${focusRing} ${
                    selected
                      ? "bg-surface font-bold text-subtle-text shadow-[0_1px_2px_rgba(13,62,57,0.12)]"
                      : "bg-transparent font-medium text-text-secondary"
                  }`}
                >
                  {t(`list.scope${key === "mine" ? "Mine" : "Company"}`)}{" "}
                  <span className="font-medium">
                    {scopeTotals[key] ?? t("list.statEmpty")}
                  </span>
                </button>
              );
            })}
          </div>
          <span className="text-sm leading-5 text-text-secondary">
            {scope === "mine"
              ? t("list.scopeNoteMine")
              : t("list.scopeNoteCompany")}
          </span>
        </div>

        <div
          role="tablist"
          aria-label={t("list.columns.status")}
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
                  setPage(1);
                }}
                className={`h-13 shrink-0 cursor-pointer border-b-2 bg-transparent text-sm whitespace-nowrap ${focusRing} ${
                  selected
                    ? "border-primary font-bold text-subtle-text"
                    : "border-transparent font-medium text-text-secondary hover:text-subtle-text"
                }`}
              >
                {tab.key === "all" ? t("list.tabAll") : t(`status.${tab.key}`)}{" "}
                <span className="font-medium text-text-secondary">
                  {tab.count ?? t("list.statEmpty")}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-divider p-4 mobile:flex-col mobile:items-stretch">
          <TextInput
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("list.searchPlaceholderCustomer")}
            aria-label={t("list.search")}
            className="max-w-90"
          />
          <SelectInput
            aria-label={t("list.project")}
            value={project}
            onChange={(event) => setProject(event.target.value)}
            className="max-w-50"
          >
            <option value="">{t("list.allProjects")}</option>
            {allProjects.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </SelectInput>
          <SelectInput
            aria-label={t("list.type")}
            value={type}
            onChange={(event) => {
              setType(event.target.value as "" | ReportType);
              setPage(1);
            }}
            className="max-w-42.5"
          >
            <option value="">{t("list.allTypes")}</option>
            <option value="hardware">{t("type.hardware")}</option>
            <option value="software">{t("type.software")}</option>
          </SelectInput>
        </div>

        <div className="mobile:hidden">
          <Table
            columns={columns}
            data={rows}
            getRowKey={(row) => row.id}
            caption={t("list.captionCustomer")}
            emptyMessage={emptyMessage}
            loadingContent={list.isLoading ? t("list.loading") : undefined}
            className="rounded-none border-0 shadow-none"
            tableClassName="min-w-250"
          />
        </div>

        <div
          aria-busy={list.isLoading}
          className="hidden flex-col gap-3 p-4 mobile:flex"
        >
          {list.isLoading || rows.length === 0 ? (
            <p className="m-0 py-8 text-center text-text-secondary">
              {list.isLoading ? t("list.loading") : emptyMessage}
            </p>
          ) : (
            rows.map((row) => (
              <div
                key={row.id}
                className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4"
              >
                <span className="flex items-center justify-between gap-2">
                  <Link
                    href={`/reports/${row.id}`}
                    className="text-sm font-semibold text-primary"
                    aria-label={t("list.openDetail", { code: row.code })}
                  >
                    {row.code}
                  </Link>
                  <span
                    className={`${chipClassName} ${reportStatusClass[row.status]}`}
                  >
                    {t(`status.${row.status}`)}
                  </span>
                </span>
                <span className="truncate font-medium">{row.content}</span>
                <span className="flex flex-wrap items-center gap-2 text-sm text-text-secondary">
                  <span
                    className={`${chipClassName} ${reportTypeClass[row.equipment.type]}`}
                  >
                    {t(`type.${row.equipment.type}`)}
                  </span>
                  <span>
                    {row.reporter.name}
                    {row.isMine ? `（${t("me")}）` : ""}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{row.project.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDateTime(row.createTime)}</span>
                </span>
                <span className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-text-secondary">
                    {noteOf(row)}
                  </span>
                  {row.canReject && rejectButton(row)}
                </span>
              </div>
            ))
          )}
        </div>

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          onPageChange={setPage}
          showPageSize={false}
          className="border-t border-divider"
          labels={{
            summary: t("list.total", { count: total }),
            navigation: tp("label"),
            previous: tp("previous"),
            next: tp("next"),
            page: (number) => tp("page", { page: number }),
            pageSize: tp("pageSize"),
          }}
        />
      </div>

      <RejectDialog
        open={rejectTarget !== null}
        code={rejectTarget?.code}
        onClose={() => setRejectTarget(null)}
        onConfirm={(reason) => void confirmReject(reason)}
      />
    </div>
  );
}
