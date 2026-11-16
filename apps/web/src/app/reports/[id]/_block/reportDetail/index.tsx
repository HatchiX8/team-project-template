"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { LuLock } from "react-icons/lu";

import { canViewReports } from "@/config/auth";
import { HttpError } from "@/lib/http";
import { toHttpError } from "@/lib/http/error";
import { getErrorMessage } from "@/lib/i18n/error-message";
import { useAppSelector } from "@/store/hooks";

import { getErrorReport } from "@/app/reports/[id]/_block/reportDetail/api/api";
import type { ReportDetail as ReportDetailData } from "@/app/reports/[id]/_block/reportDetail/api/types";

import { CustomerView } from "@/app/reports/[id]/_block/reportDetail/comps/customer-view";
import { ProcessingView } from "@/app/reports/[id]/_block/reportDetail/comps/processing-view";

/**
 * 一次查詢的結果；`key` 記錄查詢的回報單 ID，ID 改變後到新結果回來前視為載入中。
 * `loadedAt` 為取得資料的時間，供計算剩餘駁回時數。
 * `fetchedAt` 為向詳情 API 查詢的時間；操作成功以回傳詳情更新時保留原值。
 */
type Loaded<T> =
  | { key: string; status: "success"; data: T; loadedAt: number; fetchedAt: number }
  | { key: string; status: "error"; error: unknown };

export default function ReportDetail({ reportId }: { reportId: string }) {
  const t = useTranslations("reports");
  // 依登入者的系統角色控制頁面；權限仍以後端為準（routing.md「依角色控制頁面」）。
  const roleId = useAppSelector((state) => state.auth.user?.roleId);

  if (!roleId) return null;

  // analyst 與其他沒有回報單查看權限的角色：顯示無權限畫面，不查詢詳情。
  if (!canViewReports(roleId)) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-divider bg-surface px-6 py-12 text-center shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)]">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary-100 text-subtle-text">
          <LuLock className="size-6" aria-hidden="true" />
        </span>
        <h1 className="m-0 text-xl leading-7 font-bold text-primary-900">
          {t("detail.noAccessTitle")}
        </h1>
        <p className="m-0 max-w-90 text-sm leading-5 text-text-secondary">
          {t("detail.noAccessDescription")}
        </p>
      </div>
    );
  }

  // 客戶看客戶檢視；一般人員、專案負責人與系統管理員看處理檢視。
  return <ReportDetailContent reportId={reportId} isCustomer={roleId === "user"} />;
}

function ReportDetailContent({
  reportId,
  isCustomer,
}: {
  reportId: string;
  isCustomer: boolean;
}) {
  const t = useTranslations("reports");
  const te = useTranslations("error");
  const [result, setResult] = useState<Loaded<ReportDetailData> | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [notice, setNotice] = useState("");

  // 依網址上的回報單 ID 取得詳情；可見範圍由後端依登入者決定。
  // reloadCount 改變時重新取得（例如受理時發現已被他人受理）。
  useEffect(() => {
    const controller = new AbortController();
    getErrorReport(reportId, controller.signal).then(
      (data) => {
        const now = Date.now();
        setResult({ key: reportId, status: "success", data, loadedAt: now, fetchedAt: now });
      },
      (error: unknown) => {
        if (!(error instanceof HttpError && error.kind === "canceled"))
          setResult({ key: reportId, status: "error", error });
      },
    );
    return () => controller.abort();
  }, [reportId, reloadCount]);

  const loaded = result?.key === reportId ? result : null;

  /** 操作成功時以 API 回傳的詳情更新整頁，不另外再查一次。 */
  function applyReport(data: ReportDetailData) {
    setNotice("");
    setResult((previous) => {
      const now = Date.now();
      const fetchedAt =
        previous?.key === reportId && previous.status === "success" ? previous.fetchedAt : now;
      return { key: reportId, status: "success", data, loadedAt: now, fetchedAt };
    });
  }

  function reloadWithNotice(message: string) {
    setNotice(message);
    setReloadCount((count) => count + 1);
  }

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {notice && (
        <div role="status" className="rounded-lg bg-warning-bg px-4 py-3 text-sm text-warning">
          {notice}
        </div>
      )}
      {loaded === null ? (
        <p role="status" className="m-0 text-sm text-text-secondary">
          {t("detail.loading")}
        </p>
      ) : loaded.status === "error" ? (
        <div role="alert" className="rounded-lg bg-danger-bg px-4 py-3 text-sm text-danger">
          {t("detail.loadFailed", {
            message: getErrorMessage(te, toHttpError(loaded.error).code),
          })}
        </div>
      ) : isCustomer ? (
        <CustomerView
          key={loaded.data.id}
          report={loaded.data}
          loadedAt={loaded.loadedAt}
          onReportChange={applyReport}
          onReloadWithNotice={reloadWithNotice}
        />
      ) : (
        // 重新查詢詳情時才重新掛載，清除尚未儲存的輸入；操作成功以回傳詳情更新時
        // 不重新掛載，保留其他區塊尚未儲存的輸入（例如儲存內部備註時的處理回覆草稿）。
        <ProcessingView
          key={`${loaded.data.id}-${loaded.fetchedAt}`}
          report={loaded.data}
          onReportChange={applyReport}
          onReloadWithNotice={reloadWithNotice}
        />
      )}
    </div>
  );
}
