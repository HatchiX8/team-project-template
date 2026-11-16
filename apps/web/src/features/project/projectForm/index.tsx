"use client";

import { isManagerCandidate } from "@/features/project/projectForm/comps/candidates";
export { isManagerCandidate } from "@/features/project/projectForm/comps/candidates";
import { useProjectWrite } from "@/features/project/use-project-write";
import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Button } from "@/components/common/button";
import { DateInput, SelectInput, TextInput } from "@/components/common/input";
import { createValidationErrorMap } from "@/lib/validation";
import {
  Errors,
  Field,
  Notice,
  outlineClass,
  textareaClass,
} from "@/components/common/form-layout";
import {
  type Company,
  type Person,
  type Project,
  type Viewer,
} from "@/features/project/types";

export type ProjectValues = {
  name: string;
  companyId: string;
  managerUserId: string;
  startDate: string;
  endDate: string;
  description: string;
};

export function ProjectForm({
  project,
  viewer,
  companies = [],
  people = [],
  onCancel,
  onSave,
  mode = "create",
}: {
  project?: Project;
  viewer?: Viewer;
  companies?: readonly Company[];
  people?: readonly Person[];
  onCancel?: () => void;
  onSave?: (values: ProjectValues) => Promise<void>;
  mode?: "create" | "edit";
}) {
  const write = useProjectWrite();
  const t = useTranslations("projects");
  const tc = useTranslations("common");
  const tv = useTranslations("validation");
  const id = useId();
  const managers = people.filter(isManagerCandidate);
  const options = companies.filter(
    (company) =>
      company.status === "active" &&
      (viewer?.role === "admin" || !company.internal),
  );
  const [values, setValues] = useState<ProjectValues>({
    name: project?.name ?? "",
    companyId: project?.companyId ?? "",
    managerUserId:
      project?.managerUserId ??
      (viewer?.role === "manager" ? viewer.id : (managers[0]?.id ?? "")),
    startDate: project?.startDate ?? "",
    endDate: project?.endDate ?? "",
    description: project?.description ?? "",
  });
  const [error, setError] = useState<z.ZodError<ProjectValues> | null>(null);
  const errors = error ? z.treeifyError(error) : undefined;
  const set = (key: keyof ProjectValues, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));
  const required = z
    .string()
    .trim()
    .min(1, { error: tv("required") });
  const schema = z
    .object({
      name: required.refine((value) => Array.from(value).length <= 100),
      companyId: required,
      managerUserId: required,
      startDate: z.iso.date(),
      endDate: z.union([z.literal(""), z.iso.date()]),
      description: z
        .string()
        .refine(
          (value) => new TextEncoder().encode(value.trim()).length <= 65535,
          {
            message: t("validation.descriptionBytes"),
          },
        ),
    })
    .refine((value) => !value.endDate || value.endDate >= value.startDate, {
      path: ["endDate"],
      message: t("validation.dateOrder"),
    });
  const messages = (key: keyof ProjectValues) =>
    errors?.properties?.[key]?.errors;
  const empty = mode === "create";

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        const result = schema.safeParse(values, {
          error: createValidationErrorMap(tv),
        });
        setError(result.success ? null : result.error);
        if (result.success && onSave) void write.run(() => onSave(result.data));
      }}
    >
      <Errors id={`${id}-root`} messages={errors?.errors} />
      {mode === "edit" && (
        <div className="flex flex-col gap-2">
          <span className="font-semibold">{t("fields.code")}</span>
          <code className="w-fit rounded bg-subtle px-3 py-1 text-sm">
            {project?.code ?? tc("emptyValue")}
          </code>
        </div>
      )}
      <Field label={t("fields.name")} required requiredLabel={t("required")}>
        <TextInput
          name="name"
          value={values.name}
          onChange={(event) => set("name", event.target.value)}
          aria-invalid={!!messages("name")?.length}
          aria-describedby={`${id}-name`}
          placeholder={t("placeholders.name")}
        />
        <Errors id={`${id}-name`} messages={messages("name")} />
      </Field>
      {empty && (
        <>
          <Field
            label={t("fields.company")}
            required
            requiredLabel={t("required")}
          >
            <SelectInput
              value={values.companyId}
              onChange={(event) => set("companyId", event.target.value)}
              disabled={!options.length}
              aria-describedby={`${id}-company`}
              aria-invalid={!!messages("companyId")?.length}
            >
              <option value="" disabled>
                {t(options.length ? "selectCompany" : "noCompanies")}
              </option>
              {options.map((company) => (
                <option value={company.id} key={company.id}>
                  {company.name}
                </option>
              ))}
            </SelectInput>
            <Errors id={`${id}-company`} messages={messages("companyId")} />
          </Field>
          <p className="m-0 text-sm text-text-secondary">{t("companyHint")}</p>
          <Field
            label={t("fields.manager")}
            required
            requiredLabel={t("required")}
          >
            <SelectInput
              value={values.managerUserId}
              onChange={(event) => set("managerUserId", event.target.value)}
              disabled={viewer?.role === "manager" || !managers.length}
              aria-describedby={`${id}-manager`}
            >
              {viewer?.role === "manager" ? (
                <option value={viewer.id}>{viewer.name}</option>
              ) : (
                <>
                  {!managers.length && (
                    <option value="" disabled>
                      {t("noManagers")}
                    </option>
                  )}
                  {managers.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </>
              )}
            </SelectInput>
            <Errors id={`${id}-manager`} messages={messages("managerUserId")} />
          </Field>
          {viewer?.role === "manager" && (
            <p className="m-0 text-sm text-text-secondary">
              {t("selfManager")}
            </p>
          )}
          {viewer?.role !== "manager" && !managers.length && (
            <Notice>{t("noManagers")}</Notice>
          )}
        </>
      )}
      <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
        <Field
          label={t("fields.startDate")}
          required
          requiredLabel={t("required")}
        >
          <DateInput
            value={values.startDate}
            onChange={(event) => set("startDate", event.target.value)}
            aria-invalid={!!messages("startDate")?.length}
            aria-describedby={`${id}-start`}
          />
          <Errors id={`${id}-start`} messages={messages("startDate")} />
        </Field>
        <Field label={t("fields.endDate")}>
          <DateInput
            value={values.endDate}
            min={values.startDate || undefined}
            onChange={(event) => set("endDate", event.target.value)}
            aria-invalid={!!messages("endDate")?.length}
            aria-describedby={`${id}-end`}
          />
          <Errors id={`${id}-end`} messages={messages("endDate")} />
        </Field>
      </div>
      <Field label={t("fields.description")}>
        <textarea
          rows={3}
          className={textareaClass}
          value={values.description}
          onChange={(event) => set("description", event.target.value)}
          aria-invalid={!!messages("description")?.length}
          aria-describedby={`${id}-description`}
        />
        <Errors id={`${id}-description`} messages={messages("description")} />
      </Field>
      <div className="flex flex-wrap justify-end gap-3">
        {onCancel && (
          <button type="button" className={outlineClass} onClick={onCancel}>
            {t("cancel")}
          </button>
        )}
        <Button
          type="submit"
          disabled={!onSave || write.pending}
          aria-describedby={`${id}-save-hint`}
        >
          {t(mode === "edit" ? "saveBasic" : "create")}
        </Button>
      </div>
      <p
        id={`${id}-save-hint`}
        className="m-0 text-right text-xs text-text-secondary"
      >
        {write.error && <span role="alert">{write.error}</span>}
      </p>
    </form>
  );
}
