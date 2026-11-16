import { isManagerCandidate } from "@/features/project";
import { useProjectWrite } from "@/features/project/use-project-write";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/common/button";
import { SelectInput } from "@/components/common/input";
import {
  Field,
  FormDialog,
  Notice,
  outlineClass,
} from "@/components/common/form-layout";
import type { Company, Person } from "@/features/project";
import type { ProjectDetailData } from "@/app/projects/[id]/_block/projectDetail/types";

export function AssignmentDialog({
  kind,
  project,
  companies,
  people,
  onClose,
  onSave,
}: {
  kind: "company" | "manager";
  project: ProjectDetailData;
  companies: readonly Company[];
  people: readonly Person[];
  onClose: () => void;
  onSave: (id: string) => Promise<void>;
}) {
  const write = useProjectWrite();
  const t = useTranslations("projects");
  const options =
    kind === "company"
      ? companies.filter(
          (item) => item.status === "active" && item.id !== project.companyId,
        )
      : people.filter(isManagerCandidate);
  const [value, setValue] = useState(
    kind === "manager" ? project.managerUserId : (options[0]?.id ?? ""),
  );
  return (
    <FormDialog
      title={t(kind === "company" ? "changeCompany" : "changeManager")}
      onClose={() => {
        if (!write.pending) onClose();
      }}
    >
      <div className="flex flex-col gap-5">
        {kind === "company" && <Notice>{t("changeCompanyHint")}</Notice>}
        <Field
          label={t(kind === "company" ? "fields.company" : "fields.manager")}
          required
          requiredLabel={t("required")}
        >
          <SelectInput
            value={value}
            onChange={(event) => setValue(event.target.value)}
            disabled={!options.length}
          >
            {kind === "manager" &&
              !options.some((item) => item.id === project.managerUserId) && (
                <option value={project.managerUserId} disabled>
                  {project.managerName}
                </option>
              )}
            {!options.length && kind === "company" && (
              <option value="" disabled>
                {t("noCompanies")}
              </option>
            )}
            {options.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        {!options.length && (
          <Notice>
            {t(kind === "company" ? "noCompanies" : "noManagers")}
          </Notice>
        )}
        <p className="m-0 text-sm text-text-secondary">
          {write.error && <span role="alert">{write.error}</span>}
        </p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className={outlineClass}
            disabled={write.pending}
            onClick={onClose}
          >
            {t("cancel")}
          </button>
          <Button
            disabled={
              write.pending || !options.some((option) => option.id === value)
            }
            onClick={() => void write.run(() => onSave(value))}
          >
            {t("confirmChange")}
          </Button>
        </div>
      </div>
    </FormDialog>
  );
}
