"use client";

import type { ProjectListItem } from "@/app/projects/_block/projectList/types";

import * as api from "@/app/projects/_data/project-api";
import { useAppSelector } from "@/store/hooks";
import { http, HttpError } from "@/lib/http";
import {
  ProjectForm,
  ProjectStatusBadge as Status,
  ProjectStatusDialog,
} from "@/features/project";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { FiPlus } from "react-icons/fi";
import { Button } from "@/components/common/button";
import { SelectInput, TextInput } from "@/components/common/input";
import { Pagination } from "@/components/common/pagination";
import { Table, type TableProps } from "@/components/common/table";
import {
  FormDialog,
  dangerLinkClass,
  linkClass,
} from "@/components/common/form-layout";
import { type Company, type Person, type Viewer } from "@/features/project";

export function ProjectList() {
  const user = useAppSelector((state) => state.auth.user);
  const viewer: Viewer | undefined =
    user && (user.roleId === "admin" || user.roleId === "manager")
      ? { id: user.id, name: user.name, role: user.roleId }
      : undefined;
  const [companies, setCompanies] = useState<Company[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [candidatesFailed, setCandidatesFailed] = useState(false);
  const [result, setResult] = useState<{
    items: ProjectListItem[];
    total: number;
  } | null>(null);
  const [listFailed, setListFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [writeSucceeded, setWriteSucceeded] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [statusPending, setStatusPending] = useState(false);

  const t = useTranslations("projects");
  const tp = useTranslations("common.pagination");
  const [query, setQuery] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [createOpen, setCreateOpen] = useState(false);
  const [createUncertain, setCreateUncertain] = useState(false);
  const [target, setTarget] = useState<ProjectListItem | null>(null);
  const isAdmin = viewer?.role === "admin";
  const allowed = isAdmin || viewer?.role === "manager";
  const activeCompanyId = isAdmin && companyId ? companyId : undefined;
  const listKey = JSON.stringify([
    viewer?.id,
    viewer?.role,
    query,
    activeCompanyId,
    page,
    pageSize,
    revision,
  ]);
  const [loadedKey, setLoadedKey] = useState("");
  const loaded = loadedKey === listKey;
  const rows = loaded ? (result?.items ?? []) : [];
  const total = loaded ? (result?.total ?? 0) : 0;

  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    void api
      .listProjects(
        { keyword: query, companyId: activeCompanyId, page, pageSize },
        controller.signal,
      )
      .then(
        (data) => {
          if (controller.signal.aborted) return;
          setResult(data);
          setListFailed(false);
          setLoadedKey(listKey);
        },
        () => {
          if (controller.signal.aborted) return;
          setResult(null);
          setListFailed(true);
          setLoadedKey(listKey);
        },
      );
    return () => controller.abort();
  }, [allowed, query, activeCompanyId, page, pageSize, listKey]);

  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    void Promise.all([
      api.companyOptions(controller.signal),
      api.userOptions("manager", controller.signal),
    ]).then(
      ([companyRows, managerRows]) => {
        if (controller.signal.aborted) return;
        setCompanies(companyRows);
        setPeople(managerRows);
        setCandidatesFailed(false);
      },
      () => {
        if (!controller.signal.aborted) setCandidatesFailed(true);
      },
    );
    return () => controller.abort();
  }, [allowed, viewer?.id, revision]);

  function afterWrite() {
    setWriteSucceeded(true);
    setRevision((value) => value + 1);
  }

  const columns: TableProps<ProjectListItem>["columns"] = [
    {
      key: "code",
      header: t("fields.code"),
      render: (project) => (
        <code className="rounded bg-subtle px-2 py-1">{project.code}</code>
      ),
    },
    {
      key: "name",
      header: t("fields.name"),
      className: "max-w-60 wrap-break-word",
      render: (project) => (
        <Link
          href={`/projects/${encodeURIComponent(project.id)}`}
          className={linkClass}
        >
          {project.name}
        </Link>
      ),
    },
    {
      key: "company",
      header: t("fields.company"),
      className: "max-w-60 wrap-break-word",
      render: (project) => project.companyName,
    },
    {
      key: "manager",
      header: t("fields.manager"),
      render: (project) => project.managerName,
    },
    {
      key: "memberCount",
      header: t("fields.members"),
      render: (project) => t("memberCount", { count: project.memberCount }),
    },
    {
      key: "status",
      header: t("fields.status"),
      render: (project) => <Status status={project.status} />,
    },
    {
      key: "actions",
      header: t("fields.actions"),
      render: (project) => (
        <div className="flex items-center gap-1">
          <Link
            href={`/projects/${encodeURIComponent(project.id)}`}
            className={linkClass}
          >
            {t("manage")}
          </Link>
          <button
            type="button"
            onClick={() => setTarget(project)}
            className={
              project.status === "active" ? dangerLinkClass : linkClass
            }
          >
            {t(project.status === "active" ? "disable" : "enable")}
          </button>
        </div>
      ),
    },
  ];

  if (!allowed) return <p role="alert">{t("noAccess")}</p>;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div>
        <h1 className="m-0 text-[28px] leading-9 font-bold text-primary-900">
          {t("title")}
        </h1>
        <p className="mt-1.5 mb-0 text-sm text-text-secondary">
          {t(isAdmin ? "introAdmin" : "introManager")}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <TextInput
          type="search"
          aria-label={t("search")}
          placeholder={t("searchPlaceholder")}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          className="max-w-80 grow basis-60"
        />
        {isAdmin && (
          <SelectInput
            aria-label={t("filterCompany")}
            value={companyId}
            onChange={(event) => {
              setCompanyId(event.target.value);
              setPage(1);
            }}
            className="max-w-60"
          >
            <option value="">{t("allCompanies")}</option>
            {companies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </SelectInput>
        )}
        <Button
          icon={<FiPlus />}
          className="ml-auto"
          disabled={
            !companies.length || candidatesFailed || (isAdmin && !people.length)
          }
          onClick={() => {
            setCreateUncertain(false);
            setCreateOpen(true);
          }}
        >
          {t("create")}
        </Button>
      </div>
      {candidatesFailed && (
        <p role="alert">
          無法載入候選資料{" "}
          <button
            type="button"
            onClick={() => setRevision((value) => value + 1)}
          >
            重試
          </button>
        </p>
      )}
      {!loaded && <p role="status">載入專案中…</p>}
      {loaded && listFailed && (
        <p role="alert">
          {writeSucceeded ? "操作成功，但資料更新失敗。" : "無法載入專案。"}{" "}
          <Button onClick={() => setRevision((value) => value + 1)}>
            重試
          </Button>
        </p>
      )}
      {loaded && !listFailed && writeSucceeded && (
        <p role="status">操作成功。</p>
      )}
      {loaded && !listFailed && (
        <section className="w-full min-w-0 overflow-hidden rounded-xl border border-divider bg-surface shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)] *:[[role=region]]:rounded-none *:[[role=region]]:border-0 *:[[role=region]]:shadow-none">
          <Table
            columns={columns}
            data={rows}
            getRowKey={(project) => project.id}
            caption={t("listCaption")}
            emptyMessage={t(query || companyId ? "noMatches" : "emptyList")}
            tableClassName="min-w-245"
          />
          <Pagination
            className="border-t border-divider"
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            labels={{
              summary: tp("summary", { total }),
              navigation: tp("label"),
              previous: tp("previous"),
              next: tp("next"),
              page: (number) => tp("page", { page: number }),
              pageSize: tp("pageSize"),
            }}
          />
        </section>
      )}
      {createOpen && (
        <FormDialog title={t("create")} onClose={() => setCreateOpen(false)}>
          <ProjectForm
            viewer={viewer}
            companies={companies}
            people={people}
            onCancel={() => setCreateOpen(false)}
            onSave={
              createUncertain
                ? undefined
                : async ({ endDate, ...values }) => {
                    try {
                      await http.post("/projects", {
                        ...values,
                        endDate: endDate || null,
                      });
                    } catch (error) {
                      if (
                        error instanceof HttpError &&
                        (error.kind === "network" ||
                          error.kind === "invalid-response" ||
                          (error.status ?? 0) >= 500)
                      ) {
                        setCreateUncertain(true);
                        setWriteSucceeded(false);
                        setRevision((value) => value + 1);
                        throw new Error(
                          "無法確認是否已建立。請先關閉表單並查詢專案列表。",
                        );
                      }
                      throw error;
                    }
                    setCreateOpen(false);
                    setPage(1);
                    afterWrite();
                  }
            }
          />
        </FormDialog>
      )}
      {target && (
        <ProjectStatusDialog
          project={target}
          onClose={() => {
            if (!statusPending) {
              setTarget(null);
              setStatusError("");
            }
          }}
          pending={statusPending}
          error={statusError}
          onConfirm={() =>
            void (async () => {
              setStatusPending(true);
              try {
                await http.patch(api.projectPath(target.id) + "/status", {
                  status: target.status === "active" ? "disabled" : "active",
                });
                setTarget(null);
                setStatusError("");
                afterWrite();
              } catch (error) {
                setStatusError(
                  error instanceof Error ? error.message : "操作失敗",
                );
              } finally {
                setStatusPending(false);
              }
            })()
          }
        />
      )}
    </div>
  );
}
