"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Pagination } from "@/components/common/pagination";

import { Button } from "@/components/common/button";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { TextInput } from "@/components/common/input";

import {
  MaintenanceDialog,
  type MaintenanceFormInput,
} from "@/app/maintenance/_block/maintenancePanel/comps/maintenance-dialog";
import {
  MaintenanceTable,
  actionClass,
} from "@/app/maintenance/_block/maintenancePanel/comps/maintenance-table";
import type {
  Company,
  MaintenanceAction,
  MaintenanceTab,
  Person,
} from "@/app/maintenance/_block/maintenancePanel/comps/preview-data";
import {
  listCompanies,
  listUsers,
} from "@/app/maintenance/_block/maintenancePanel/maintenance-api";
import { http, HttpError } from "@/lib/http";
import { useAppSelector } from "@/store/hooks";

type ListResult = {
  key: string;
  companies: Company[];
  people: Person[];
  total: number;
  error?: string;
};

export default function MaintenancePanel() {
  const viewer = useAppSelector((state) => state.auth.user);
  const viewerRole = viewer?.roleId;
  const canAccess = viewerRole === "admin" || viewerRole === "manager";
  const tabs: MaintenanceTab[] =
    viewerRole === "admin" ? ["company", "customer", "staff"] : ["company"];
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const t = useTranslations("maintenance");
  const tp = useTranslations("common.pagination");
  const [selectedTab, setTab] = useState<MaintenanceTab>("company");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState<MaintenanceAction | null>(null);
  const [message, setMessage] = useState("");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const tab = viewerRole === "admin" ? selectedTab : "company";
  const [result, setResult] = useState<ListResult>();
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const [saveError, setSaveError] = useState("");
  const key = JSON.stringify([
    viewer?.id,
    viewerRole,
    tab,
    query,
    page,
    pageSize,
    revision,
  ]);
  const current = result?.key === key ? result : undefined;

  useEffect(() => {
    if (!canAccess) return;
    const controller = new AbortController();
    const params = { keyword: query, page, pageSize };
    async function load() {
      try {
        const data =
          tab === "company"
            ? await listCompanies(params, controller.signal).then(
                (response) => ({
                  companies: response.items,
                  people: [],
                  total: response.total,
                }),
              )
            : await listUsers(tab, params, controller.signal).then(
                (response) => ({
                  companies: [],
                  people: response.items,
                  total: response.total,
                }),
              );
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(data.total / pageSize));
        if (page > lastPage) {
          setPage(lastPage);
          return;
        }
        setResult({ key, ...data });
      } catch (error) {
        if (controller.signal.aborted) return;
        setResult({
          key,
          companies: [],
          people: [],
          total: 0,
          error: error instanceof HttpError ? error.code : "UNKNOWN",
        });
      }
    }
    void load();
    return () => controller.abort();
  }, [canAccess, key, page, pageSize, query, tab]);

  function errorText(code: string) {
    const messageKey = `errors.${code}`;
    return t.has(messageKey) ? t(messageKey) : t("errors.UNKNOWN");
  }

  function selectTab(next: MaintenanceTab) {
    setPage(1);
    setTab(next);
    setQuery("");
    setMessage("");
  }

  function handleTabKey(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % tabs.length
        : event.key === "ArrowLeft"
          ? (index + tabs.length - 1) % tabs.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? tabs.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    selectTab(tabs[next]);
    tabRefs.current[next]?.focus();
  }

  async function copyKey(key: string) {
    try {
      await navigator.clipboard.writeText(key);
      setMessage(t("copied"));
    } catch {
      setMessage(t("copyFailed"));
    }
  }

  function openDialog(action: MaintenanceAction) {
    if (writing.current) return;
    setSaveError("");
    setDialog(action);
  }

  function closeDialog() {
    setDialog(null);
    setSaveError("");
  }

  async function save(action: MaintenanceAction, input?: MaintenanceFormInput) {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setSaveError("");
    setMessage("");
    const item = action.item;
    try {
      if (action.kind === "add" && input) {
        const { name, displayName, code } = input;
        await http.post("/companies", { name, displayName, code });
      } else if (item && action.kind === "edit" && input) {
        const name = input.name === item.name ? undefined : input.name;
        if ("displayName" in item) {
          const displayName =
            input.displayName === item.displayName
              ? undefined
              : input.displayName;
          if (name !== undefined || displayName !== undefined) {
            await http.patch(`/companies/${item.id}`, { name, displayName });
          }
        } else {
          const status =
            input.status === item.status ? undefined : input.status;
          const roleId =
            item.companyId && input.roleId !== item.role
              ? input.roleId
              : undefined;
          if (
            name !== undefined ||
            status !== undefined ||
            roleId !== undefined
          ) {
            await http.patch(`/users/${item.id}`, { name, status, roleId });
          }
        }
      } else if (item && action.kind === "unbind") {
        await http.post(`/users/${item.id}/unbind-company`);
      } else if (
        item &&
        (action.kind === "activate" || action.kind === "disable")
      ) {
        const path =
          action.tab === "company"
            ? `/companies/${item.id}/status`
            : `/users/${item.id}`;
        await http.patch(path, {
          status: action.kind === "disable" ? "disabled" : "active",
        });
      }
      closeDialog();
      setMessage(t("saved"));
      setRevision((value) => value + 1);
    } catch (error) {
      const text = errorText(
        error instanceof HttpError ? error.code : "UNKNOWN",
      );
      if (input) setSaveError(text);
      else setMessage(text);
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  if (!canAccess) return <p>{t("noAccess")}</p>;
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {message && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg bg-subtle px-4 py-3 text-sm text-primary-900"
        >
          <span>{message}</span>
          <button
            type="button"
            className={actionClass}
            onClick={() => setMessage("")}
          >
            {t("close")}
          </button>
        </div>
      )}
      <div
        role="tablist"
        aria-label={t("tabLabel")}
        className="flex gap-1 overflow-x-auto border-b border-divider"
      >
        {tabs.map((item, index) => (
          <button
            key={item}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            id={`maintenance-tab-${item}`}
            type="button"
            role="tab"
            aria-selected={tab === item}
            aria-controls={`maintenance-panel-${item}`}
            tabIndex={tab === item ? 0 : -1}
            onKeyDown={(event) => handleTabKey(event, index)}
            onClick={() => selectTab(item)}
            className={`flex min-h-12 shrink-0 cursor-pointer items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus-ring ${tab === item ? "border-primary text-primary" : "border-transparent text-text-secondary hover:bg-subtle"}`}
          >
            {t(`tabs.${item}`)}
          </button>
        ))}
      </div>
      {tabs.map((item) => (
        <div
          key={item}
          id={`maintenance-panel-${item}`}
          role="tabpanel"
          aria-labelledby={`maintenance-tab-${item}`}
          hidden={tab !== item}
          className={tab === item ? "flex min-w-0 flex-col gap-5" : "hidden"}
        >
          {tab === item && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <TextInput
                  type="search"
                  aria-label={t("search")}
                  placeholder={t(`searchPlaceholder.${tab}`)}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                  className="max-w-90 grow shrink basis-65"
                />
                {tab === "company" && (
                  <Button onClick={() => openDialog({ kind: "add", tab })}>
                    {t("addCompany")}
                  </Button>
                )}
              </div>
              <section className="w-full min-w-0 overflow-hidden rounded-xl border border-divider bg-surface shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)]">
                {!current && <p role="status">{t("loading")}</p>}
                {current?.error && (
                  <p role="alert">
                    {message === t("saved")
                      ? t("savedListFailed")
                      : errorText(current.error)}
                  </p>
                )}
                {current && !current.error && (
                  <>
                    <MaintenanceTable
                      tab={tab}
                      companyRows={current.companies}
                      showKey
                      people={current.people}
                      onOpen={openDialog}
                      onCopy={(key) => {
                        void copyKey(key);
                      }}
                    />
                    <Pagination
                      page={page}
                      pageSize={pageSize}
                      total={current.total}
                      onPageChange={setPage}
                      onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                      }}

                      labels={{
                        summary: tp("summary", { total: current.total }),
                        navigation: tp("label"),
                        previous: tp("previous"),
                        next: tp("next"),
                        page: (number) => tp("page", { page: number }),
                        pageSize: tp("pageSize"),
                      }}
                    />
                  </>
                )}
              </section>
            </>
          )}
        </div>
      ))}
      {dialog &&
        (dialog.kind === "add" || dialog.kind === "edit" ? (
          <MaintenanceDialog
            dialog={{ ...dialog, kind: dialog.kind }}
            onClose={closeDialog}
            busy={busy}
            saveError={saveError}
            onSave={(input) => {
              void save(dialog, input);
            }}
          />
        ) : (
          <ConfirmDialog
            open
            title={t(`dialog.${dialog.kind}Title`, {
              name: dialog.item?.name ?? "",
            })}
            description={t(
              `dialog.${dialog.kind}${dialog.tab === "company" ? "Company" : "Person"}`,
            )}
            cancelLabel={t("cancel")}
            confirmVariant={
              dialog.kind === "disable" || dialog.kind === "unbind"
                ? "danger"
                : "primary"
            }
            confirmLabel={t(
              dialog.kind === "disable"
                ? "dialog.confirmDisable"
                : dialog.kind === "unbind"
                  ? "dialog.confirmUnbind"
                  : dialog.kind,
            )}
            onCancel={closeDialog}
            onConfirm={() => {
              closeDialog();
              void save(dialog);
            }}
          />
        ))}
    </div>
  );
}
