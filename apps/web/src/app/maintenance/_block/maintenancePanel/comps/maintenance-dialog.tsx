"use client";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Button } from "@/components/common/button";
import { Field, FormDialog } from "@/components/common/form-layout";
import { TextInput, SelectInput } from "@/components/common/input";
import { SubmitButton } from "@/components/common/submit-button";
import type { Person, UserUpdate } from "@/app/maintenance/_block/maintenancePanel/api/types";

const formSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .refine((value) => value.length > 0 && Array.from(value).length <= 100),
  roleId: z.enum(["admin", "user"]),
  status: z.enum(["active", "disabled"]),
});
export function MaintenanceDialog({
  person,
  busy,
  saveError,
  onClose,
  onSave,
}: {
  person: Person;
  busy: boolean;
  saveError: string;
  onClose: () => void;
  onSave: (input: UserUpdate) => void;
}) {
  const t = useTranslations("maintenance");
  const [name, setName] = useState(person.name);
  const [roleId, setRoleId] = useState(person.roleId);
  const [status, setStatus] = useState(person.status);
  const [invalid, setInvalid] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = formSchema.safeParse({ name, roleId, status });
    if (!result.success) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    const data = result.data;
    onSave({
      ...(data.name !== person.name ? { name: data.name } : {}),
      ...(data.roleId !== person.roleId ? { roleId: data.roleId } : {}),
      ...(data.status !== person.status ? { status: data.status } : {}),
    });
  }
  return (
    <FormDialog
      title={t("editTitle")}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Field label={t("name")}>
          <TextInput
            value={name}
            disabled={busy}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={invalid}
            aria-describedby={invalid ? "person-name-error" : undefined}
          />
        </Field>
        {invalid && (
          <p id="person-name-error" role="alert">
            {t("invalidName")}
          </p>
        )}
        <Field label={t("role")}>
          <SelectInput
            value={roleId}
            disabled={busy}
            onChange={(event) => {
              if (
                event.target.value === "admin" ||
                event.target.value === "user"
              )
                setRoleId(event.target.value);
            }}
          >
            <option value="user">{t("roles.user")}</option>
            <option value="admin">{t("roles.admin")}</option>
          </SelectInput>
        </Field>
        <Field label={t("status")}>
          <SelectInput
            value={status}
            disabled={busy}
            onChange={(event) => {
              if (
                event.target.value === "active" ||
                event.target.value === "disabled"
              )
                setStatus(event.target.value);
            }}
          >
            <option value="active">{t("statuses.active")}</option>
            <option value="disabled">{t("statuses.disabled")}</option>
          </SelectInput>
        </Field>
        {saveError && <p role="alert">{saveError}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button disabled={busy} onClick={onClose}>
            {t("cancel")}
          </Button>
          <SubmitButton isPending={busy} pendingLabel={t("saving")}>
            {t("save")}
          </SubmitButton>
        </div>
      </form>
    </FormDialog>
  );
}
