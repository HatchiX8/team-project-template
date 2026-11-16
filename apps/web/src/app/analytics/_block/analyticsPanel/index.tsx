"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { FiSearch } from "react-icons/fi";

import { Button } from "@/components/common/button";
import { SubmitButton } from "@/components/common/submit-button";
import { DateInput, SelectInput } from "@/components/common/input";
import { Errors, Field } from "@/components/common/form-layout";
import { Panel } from "@/app/analytics/_block/analyticsPanel/comps/panel";
import { Results } from "@/app/analytics/_block/analyticsPanel/comps/results";
import {
  getAnalyticsExport,
  getAnalyticsOptions,
  getAnalyticsSummary,
} from "@/app/analytics/_block/analyticsPanel/api";
import { getDefaultPeriod } from "@/app/analytics/_block/analyticsPanel/date-range";
import { createQuerySchema } from "@/app/analytics/_block/analyticsPanel/query";
import { canViewAnalytics } from "@/config/auth";
import { HttpError } from "@/lib/http";
import { useAppSelector } from "@/store/hooks";
import {
  groupings,
  type AnalyticsFilters,
  type AnalyticsOptions,
  type AnalyticsSummary,
} from "@/app/analytics/_block/analyticsPanel/types";

export function AnalyticsPanel({ asOf }: { asOf: string }) {
  const user = useAppSelector((state) => state.auth.user);
  const t = useTranslations("analytics");
  if (!user || !canViewAnalytics(user.roleId)) {
    return <p role="alert">{t("noAccess")}</p>;
  }
  return <AnalyticsQuery key={user.id} asOf={asOf} />;
}

function AnalyticsQuery({ asOf }: { asOf: string }) {
  const t = useTranslations("analytics");
  const id = useId();
  const [initialFilters] = useState<AnalyticsFilters>(() => ({
    companyId: "",
    projectId: "",
    ...getDefaultPeriod(asOf),
    groupBy: "company",
  }));
  const [draft, setDraft] = useState(initialFilters);
  const [options, setOptions] = useState<AnalyticsOptions | null>(null);
  const [optionsFailed, setOptionsFailed] = useState(false);
  const [optionsAttempt, setOptionsAttempt] = useState(0);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<
    "searchFailed" | "projectMissing" | "noAccess" | null
  >(null);
  const activeQuery = useRef<AbortController | null>(null);
  const activeExport = useRef<AbortController | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);

  const loadSummary = useCallback(async (filters: AnalyticsFilters) => {
    if (activeQuery.current) return;
    const controller = new AbortController();
    activeQuery.current = controller;
    setSearchError(null);
    setSearching(true);
    try {
      const data = await getAnalyticsSummary(filters, controller.signal);
      if (!controller.signal.aborted) setSummary(data);
    } catch (failure) {
      if (controller.signal.aborted) return;
      const code = failure instanceof HttpError ? failure.code : null;
      if (code === "FORBIDDEN") setSummary(null);
      setSearchError(
        code === "PROJECT_NOT_FOUND"
          ? "projectMissing"
          : code === "FORBIDDEN"
            ? "noAccess"
            : "searchFailed",
      );
    } finally {
      activeQuery.current = null;
      if (!controller.signal.aborted) setSearching(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadOptions() {
      try {
        const data = await getAnalyticsOptions(controller.signal);
        if (!controller.signal.aborted) setOptions(data);
      } catch {
        if (!controller.signal.aborted) setOptionsFailed(true);
      }
      if (!controller.signal.aborted && optionsAttempt === 0) {
        await loadSummary(initialFilters);
      }
    }
    void loadOptions();
    return () => controller.abort();
  }, [initialFilters, loadSummary, optionsAttempt]);

  useEffect(() => () => activeQuery.current?.abort(), []);
  useEffect(() => () => activeExport.current?.abort(), []);

  const [error, setError] = useState<z.ZodError<AnalyticsFilters> | null>(null);
  const errors = error ? z.treeifyError(error) : undefined;
  const messages = (key: keyof AnalyticsFilters) =>
    errors?.properties?.[key]?.errors;
  const companies = options?.companies ?? [];
  const allProjects = options?.projects ?? [];
  const projects = allProjects.filter(
    (project) => !draft.companyId || project.companyId === draft.companyId,
  );

  function setField(key: keyof AnalyticsFilters, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function changeCompany(companyId: string) {
    setDraft((current) => ({
      ...current,
      companyId,
      projectId:
        !companyId ||
        options?.projects.some(
          (project) =>
            project.id === current.projectId && project.companyId === companyId,
        )
          ? current.projectId
          : "",
    }));
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((!options && !optionsFailed) || activeQuery.current) return;
    setSearchError(null);
    const schema = createQuerySchema({
      dateInvalid: t("validation.dateInvalid"),
      datePair: t("validation.datePair"),
      dateOrder: t("validation.dateOrder"),
      periodTooLong: t("validation.periodTooLong"),
      groupInvalid: t("validation.groupInvalid"),
    });
    const result = schema.safeParse(draft);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setError(null);
    void loadSummary(result.data);
  }

  async function exportSummary() {
    if (!summary || activeExport.current) return;

    const controller = new AbortController();
    activeExport.current = controller;
    setExportFailed(false);
    setExporting(true);
    try {
      const { blob, contentDisposition } = await getAnalyticsExport(
        summary.appliedFilters,
        controller.signal,
      );
      if (controller.signal.aborted) return;

      const link = document.createElement("a");
      const fileUrl = URL.createObjectURL(blob);
      link.href = fileUrl;
      link.download =
        contentDisposition?.match(/;\s*filename="([^"/\\]+\.xlsx)"/i)?.[1] ??
        "analytics.xlsx";
      try {
        document.body.append(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(fileUrl), 0);
      }
    } catch {
      if (!controller.signal.aborted) setExportFailed(true);
    } finally {
      activeExport.current = null;
      if (!controller.signal.aborted) setExporting(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="space-y-1.5">
        <h1 className="m-0 text-[28px] leading-9 font-bold text-primary-900">
          {t("title")}
        </h1>
        <p className="m-0 text-base leading-6 text-text-secondary">
          {t("scopeAll")}
        </p>
      </div>

      <Panel className="px-6 py-5 max-md:px-4" labelledBy={`${id}-query`}>
        <h2 id={`${id}-query`} className="sr-only">
          {t("queryTitle")}
        </h2>
        {!options &&
          (optionsFailed ? (
            <>
              <p role="alert">{t("optionsFailed")}</p>
              <Button
                onClick={() => {
                  setOptionsFailed(false);
                  setOptionsAttempt((attempt) => attempt + 1);
                }}
              >
                {t("retryOptions")}
              </Button>
            </>
          ) : (
            <p role="status">{t("optionsLoading")}</p>
          ))}
        <form noValidate onSubmit={search} className="flex flex-col gap-4">
          <div className="grid grid-cols-4 items-start gap-4 max-xl:grid-cols-2 max-md:grid-cols-1">
            <Field label={t("company")}>
              <SelectInput
                value={draft.companyId}
                disabled={!options}
                onChange={(event) => changeCompany(event.target.value)}
                aria-invalid={Boolean(messages("companyId")?.length)}
                aria-describedby={`${id}-company-error`}
              >
                <option value="">{t("allCompanies")}</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </SelectInput>
              <Errors
                id={`${id}-company-error`}
                messages={messages("companyId")}
              />
            </Field>
            <Field label={t("project")}>
              <SelectInput
                value={draft.projectId}
                disabled={!options}
                onChange={(event) => setField("projectId", event.target.value)}
                aria-invalid={Boolean(messages("projectId")?.length)}
                aria-describedby={`${id}-project-error`}
              >
                <option value="">{t("allProjects")}</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {t("projectOption", {
                      name: project.name,
                      code: project.code,
                    })}
                  </option>
                ))}
              </SelectInput>
              <Errors
                id={`${id}-project-error`}
                messages={messages("projectId")}
              />
            </Field>
            <Field label={t("startDate")}>
              <DateInput
                value={draft.startDate}
                onChange={(event) => setField("startDate", event.target.value)}
                aria-invalid={Boolean(messages("startDate")?.length)}
                aria-describedby={`${id}-start-error`}
              />
              <Errors
                id={`${id}-start-error`}
                messages={messages("startDate")}
              />
            </Field>
            <Field label={t("endDate")}>
              <DateInput
                value={draft.endDate}
                onChange={(event) => setField("endDate", event.target.value)}
                aria-invalid={Boolean(messages("endDate")?.length)}
                aria-describedby={`${id}-end-error`}
              />
              <Errors id={`${id}-end-error`} messages={messages("endDate")} />
            </Field>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <fieldset className="m-0 min-w-0 border-0 p-0">
              <legend className="mb-2 font-semibold">{t("groupBy")}</legend>
              <div className="flex flex-wrap gap-2">
                {groupings.map((group) => (
                  <button
                    key={group}
                    type="button"
                    aria-pressed={draft.groupBy === group}
                    onClick={() =>
                      setDraft((current) => ({ ...current, groupBy: group }))
                    }
                    className={`min-h-10 cursor-pointer rounded-md border px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${draft.groupBy === group ? "border-primary bg-primary-100 font-bold text-primary-800" : "border-input-border bg-surface font-medium text-text-primary hover:bg-subtle"}`}
                  >
                    {t(`grouping.${group}`)}
                  </button>
                ))}
              </div>
              <Errors id={`${id}-group-error`} messages={messages("groupBy")} />
            </fieldset>
            <SubmitButton
              disabled={!options && !optionsFailed}
              isPending={searching}
              pendingLabel={t("searching")}
              icon={<FiSearch />}
              className="max-md:w-full"
            >
              {t("search")}
            </SubmitButton>
          </div>
          <p className="m-0 text-xs leading-5 text-text-secondary">
            {t("periodHint")}
          </p>
          {searchError && <p role="alert">{t(searchError)}</p>}
        </form>
      </Panel>

      {summary && (
        <Results
          data={{ companies, projects: allProjects }}
          filters={summary.appliedFilters}
          rows={summary.rows}
          total={summary.total}
          exporting={exporting}
          exportFailed={exportFailed}
          onExport={() => void exportSummary()}
        />
      )}
    </div>
  );
}
