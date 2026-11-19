"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/common/button";
import { Table, type TableProps } from "@/components/common/table";
import { Pagination } from "@/components/common/pagination";
import { TextInput } from "@/components/common/input";
import { canManageUsers } from "@/config/auth";
import { formatDateTime } from "@/lib/date-time";
import { HttpError } from "@/lib/http";
import { getErrorMessage } from "@/lib/i18n/error-message";
import { useAppSelector } from "@/store/hooks";
import { listUsers, updateUser } from "@/app/maintenance/_block/maintenancePanel/api/api";
import type { Person, UserUpdate } from "@/app/maintenance/_block/maintenancePanel/api/types";
import { MaintenanceDialog } from "@/app/maintenance/_block/maintenancePanel/comps/maintenance-dialog";
import type { PaginatedData } from "@/types/api";

type ListResult = { key: string; data?: PaginatedData<Person>; error?: string };
export default function MaintenancePanel() {
  const user = useAppSelector((state) => state.auth.user);
  const token = useAppSelector((state) => state.auth.accessToken);
  const canAccess = Boolean(token) && canManageUsers(user?.roleId);
  const t = useTranslations("maintenance");
  const te = useTranslations("error");
  const tp = useTranslations("common.pagination");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<ListResult>();
  const [person, setPerson] = useState<Person>();
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const writing = useRef(false);
  const key = JSON.stringify([user?.id, keyword, page, pageSize, revision]);
  const current = result?.key === key ? result : undefined;
  useEffect(() => {
    if (!canAccess) return;
    const controller = new AbortController();
    async function load() {
      try {
        const data = await listUsers(
          { keyword, page, pageSize },
          controller.signal,
        );
        if (!controller.signal.aborted) setResult({ key, data });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({
            key,
            error: error instanceof HttpError ? error.code : "UNKNOWN",
          });
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [canAccess, key, keyword, page, pageSize]);

  async function save(input: UserUpdate) {
    if (!person || writing.current) return;
    writing.current = true;
    setBusy(true);
    setSaveError("");
    setSaved(false);
    try {
      if (Object.keys(input).length > 0) await updateUser(person.id, input);
      setPerson(undefined);
      setSaved(true);
      setRevision((value) => value + 1);
    } catch (error) {
      setSaveError(
        getErrorMessage(
          te,
          error instanceof HttpError ? error.code : "UNKNOWN",
        ),
      );
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  const columns: TableProps<Person>["columns"] = [
    { key: "name", header: t("name"), render: (row) => row.name },
    {
      key: "role",
      header: t("role"),
      render: (row) => t("roles." + row.roleId),
    },
    {
      key: "status",
      header: t("status"),
      render: (row) => t("statuses." + row.status),
    },
    {
      key: "created",
      header: t("created"),
      render: (row) => formatDateTime(row.createTime),
    },
    {
      key: "actions",
      header: t("actions"),
      render: (row) => (
        <Button
          disabled={busy}
          onClick={() => {
            setSaveError("");
            setPerson(row);
          }}
        >
          {t("edit")}
        </Button>
      ),
    },
  ];
  if (!canAccess)
    return <p role="status">{user ? t("noAccess") : t("notConnected")}</p>;
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <TextInput
        type="search"
        aria-label={t("search")}
        placeholder={t("search")}
        value={keyword}
        onChange={(event) => {
          setKeyword(event.target.value);
          setPage(1);
          setSaved(false);
        }}
      />
      {saved && <p role="status">{t("saved")}</p>}
      {current?.error ? (
        <div role="alert">
          <p>
            {saved ? t("savedListFailed") : getErrorMessage(te, current.error)}
          </p>
          <Button onClick={() => setRevision((value) => value + 1)}>
            {t("retry")}
          </Button>
        </div>
      ) : (
        <>
          <Table
            columns={columns}
            data={current?.data?.items ?? []}
            getRowKey={(row) => row.id}
            caption={t("title")}
            emptyMessage={t("empty")}
            loadingContent={!current ? t("loading") : undefined}
          />
          {current?.data && (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={current.data.total}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              disabled={busy}
              labels={{
                summary: tp("summary", { total: current.data.total }),
                navigation: tp("label"),
                previous: tp("previous"),
                next: tp("next"),
                page: (number) => tp("page", { page: number }),
                pageSize: tp("pageSize"),
              }}
            />
          )}
        </>
      )}
      {person && (
        <MaintenanceDialog
          key={person.id}
          person={person}
          busy={busy}
          saveError={saveError}
          onClose={() => {
            if (!busy) setPerson(undefined);
          }}
          onSave={(input) => {
            void save(input);
          }}
        />
      )}
    </div>
  );
}
