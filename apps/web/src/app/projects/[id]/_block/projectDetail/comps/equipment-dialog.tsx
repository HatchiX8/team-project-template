import { useProjectWrite } from "@/features/project/use-project-write";
import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Button } from "@/components/common/button";
import { SelectInput, TextInput } from "@/components/common/input";
import { createValidationErrorMap } from "@/lib/validation";
import type {
  Equipment,
  ProjectDetailData,
} from "@/app/projects/[id]/_block/projectDetail/types";
import {
  Errors,
  Field,
  FormDialog,
  outlineClass,
} from "@/components/common/form-layout";

export function EquipmentDialog({
  project,
  equipment,
  onClose,
  onSave,
}: {
  project: ProjectDetailData;
  equipment?: Equipment;
  onClose: () => void;
  onSave: (value: Pick<Equipment, "code" | "name" | "type">) => Promise<void>;
}) {
  const write = useProjectWrite();
  const t = useTranslations("projects");
  const tv = useTranslations("validation");
  const id = useId();
  const [code, setCode] = useState(equipment?.code ?? "");
  const [name, setName] = useState(equipment?.name ?? "");
  const [type, setType] = useState<Equipment["type"]>(
    equipment?.type ?? "hardware",
  );
  const schema = z.object({
    code: z
      .string()
      .trim()
      .min(1, { error: tv("required") })
      .refine((value) => Array.from(value).length <= 50)
      .transform((value) =>
        value.replace(/[a-z]/g, (letter) => letter.toUpperCase()),
      )
      .refine(
        (value) =>
          !project.equipments.some(
            (item) => item.id !== equipment?.id && item.code === value,
          ),
        { message: t("validation.duplicateEquipment") },
      ),
    name: z
      .string()
      .trim()
      .min(1, { error: tv("required") })
      .refine((value) => Array.from(value).length <= 100),
    type: z.enum(["hardware", "software"]),
  });
  const [error, setError] = useState<z.ZodError<z.infer<typeof schema>> | null>(
    null,
  );
  const errors = error ? z.treeifyError(error) : undefined;
  return (
    <FormDialog
      title={t(equipment ? "editEquipment" : "addEquipment")}
      onClose={() => {
        if (!write.pending) onClose();
      }}
    >
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const result = schema.safeParse(
            { code, name, type },
            { error: createValidationErrorMap(tv) },
          );
          setError(result.success ? null : result.error);
          if (result.success) void write.run(() => onSave(result.data));
        }}
      >
        <Errors id={`${id}-root`} messages={errors?.errors} />
        <Field
          label={t("equipment.code")}
          required
          requiredLabel={t("required")}
        >
          <TextInput
            value={code}
            onChange={(event) => setCode(event.target.value)}
            aria-invalid={!!errors?.properties?.code}
            aria-describedby={`${id}-code`}
          />
          <Errors
            id={`${id}-code`}
            messages={errors?.properties?.code?.errors}
          />
        </Field>
        <Field
          label={t("equipment.name")}
          required
          requiredLabel={t("required")}
        >
          <TextInput
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={!!errors?.properties?.name}
            aria-describedby={`${id}-name`}
          />
          <Errors
            id={`${id}-name`}
            messages={errors?.properties?.name?.errors}
          />
        </Field>
        <Field
          label={t("equipment.type")}
          required
          requiredLabel={t("required")}
        >
          <SelectInput
            value={type}
            onChange={(event) => {
              if (
                event.target.value === "hardware" ||
                event.target.value === "software"
              )
                setType(event.target.value);
            }}
          >
            <option value="hardware">{t("equipment.hardware")}</option>
            <option value="software">{t("equipment.software")}</option>
          </SelectInput>
        </Field>
        <p id={`${id}-hint`} className="m-0 text-sm text-text-secondary">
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
            type="submit"
            disabled={write.pending}
            aria-describedby={`${id}-hint`}
          >
            {t(equipment ? "save" : "addEquipment")}
          </Button>
        </div>
      </form>
    </FormDialog>
  );
}
