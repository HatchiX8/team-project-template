import { z } from "zod";
import { createValidationErrorMap } from "@/lib/validation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/common/button";
import { SelectInput, TextInput } from "@/components/common/input";

import type {
  Person,
  MaintenanceAction,
} from "@/app/maintenance/_block/maintenancePanel/comps/preview-data";

function Field({
  label,
  children,
  required = false,
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
}) {
  const t = useTranslations("maintenance");
  return (
    <label className="flex flex-col gap-2">
      <span className="flex items-center gap-2 font-semibold">
        {label}
        {required && (
          <span className="rounded-full bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger">
            {t("required")}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

export type MaintenanceFormInput = {
  name: string;
  displayName: string;
  code: string;
  roleId?: Person["role"];
  status: "active" | "disabled";
};

export function MaintenanceDialog({
  dialog,
  onClose,
  onSave,
  busy,
  saveError,
}: {
  dialog: Omit<MaintenanceAction, "kind"> & { kind: "add" | "edit" };
  onClose: () => void;
  onSave: (input: MaintenanceFormInput) => void;
  busy: boolean;
  saveError: string;
}) {
  const t = useTranslations("maintenance");
  const ref = useRef<HTMLDialogElement>(null);
  const company = dialog.tab === "company";
  const person: Person | undefined =
    dialog.item && "role" in dialog.item ? dialog.item : undefined;
  const tv = useTranslations("validation");
  const [name, setName] = useState(dialog.item?.name ?? "");
  const [displayName, setDisplayName] = useState(
    dialog.item && "displayName" in dialog.item ? dialog.item.displayName : "",
  );
  const [ident, setIdent] = useState(
    dialog.item && "ident" in dialog.item ? dialog.item.ident : "",
  );
  const [roleId, setRoleId] = useState(person?.role);
  const [status, setStatus] = useState<"active" | "disabled">(
    person?.status === "disabled" ? "disabled" : "active",
  );
  const [error, setError] = useState<z.ZodError<{
    name: string;
    displayName: string;
    ident: string;
  }> | null>(null);
  const errors = error ? z.treeifyError(error).properties : undefined;
  const schema = z.object({
    name: z
      .string()
      .trim()
      .min(1)
      .refine((value) => Array.from(value).length <= 100, {
        message: tv("stringMaximum", { limit: 100 }),
      }),
    displayName: company
      ? z
          .string()
          .trim()
          .min(1)
          .refine((value) => Array.from(value).length <= 20, {
            message: tv("stringMaximum", { limit: 20 }),
          })
      : z.string(),
    ident:
      company && dialog.kind === "add"
        ? z
            .string()
            .trim()
            .transform((value) =>
              value.replace(/[a-z]/g, (char) => char.toUpperCase()),
            )
            .pipe(z.string().regex(/^[A-Z0-9]{2,10}$/))
        : z.string(),
  });
  const title = t(
    dialog.kind === "add"
      ? "addCompany"
      : company
        ? "editCompany"
        : dialog.tab === "staff"
          ? "editStaff"
          : "editCustomer",
  );

  useEffect(() => {
    const element = ref.current;
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    element?.showModal();
    return () => {
      element?.close();
      trigger?.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="maintenance-dialog-title"
      onCancel={(event) => {
        if (busy) event.preventDefault();
        else onClose();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-120 overflow-y-auto rounded-xl border border-divider bg-surface p-7 text-text-primary shadow-xl backdrop:bg-primary-900/40 mobile:p-5"
    >
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (busy) return;
          const result = schema.safeParse(
            { name, displayName, ident },
            { error: createValidationErrorMap(tv) },
          );
          if (!result.success) {
            setError(result.error);
            return;
          }
          setName(result.data.name);
          setDisplayName(result.data.displayName);
          setIdent(result.data.ident);
          setError(null);
          onSave({
            name: result.data.name,
            displayName: result.data.displayName,
            code: result.data.ident,
            roleId,
            status,
          });
        }}
      >
        <h2
          id="maintenance-dialog-title"
          className="m-0 text-[22px] leading-7.5 font-bold text-primary-900"
        >
          {title}
        </h2>
        <>
          <Field
            label={t(company ? "columns.companyName" : "columns.name")}
            required
          >
            <TextInput
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={!!errors?.name}
              aria-describedby="maintenance-name-errors"
            />
            <span className="text-xs text-text-secondary">{t("nameHint")}</span>
            <span id="maintenance-name-errors" role="alert">
              {errors?.name?.errors.map((message, index) => (
                <span className="block text-sm text-danger" key={index}>
                  {message}
                </span>
              ))}
            </span>
          </Field>
          {company ? (
            <>
              <Field label={t("columns.displayName")} required>
                <TextInput
                  autoComplete="off"
                  required
                  value={displayName}
                  placeholder={t("displayNamePlaceholder")}
                  onChange={(event) => setDisplayName(event.target.value)}
                  onBlur={() => setDisplayName(displayName.trim())}
                  aria-invalid={!!errors?.displayName}
                  aria-describedby="maintenance-display-name-hint maintenance-display-name-errors"
                />
                <span
                  id="maintenance-display-name-hint"
                  className="text-xs text-text-secondary"
                >
                  {t("displayNameHint")}
                </span>
                <span id="maintenance-display-name-errors" role="alert">
                  {errors?.displayName?.errors.map((message, index) => (
                    <span className="block text-sm text-danger" key={index}>
                      {message}
                    </span>
                  ))}
                </span>
              </Field>
              <Field label={t("columns.ident")} required>
                <TextInput
                  autoComplete="off"
                  disabled={dialog.kind === "edit"}
                  value={ident}
                  onChange={(event) => setIdent(event.target.value)}
                  onBlur={() =>
                    setIdent(
                      ident
                        .trim()
                        .replace(/[a-z]/g, (char) => char.toUpperCase()),
                    )
                  }
                  aria-invalid={!!errors?.ident}
                  aria-describedby="maintenance-ident-errors"
                />
                <span id="maintenance-ident-errors" role="alert">
                  {errors?.ident?.errors.map((message, index) => (
                    <span className="block text-sm text-danger" key={index}>
                      {message}
                    </span>
                  ))}
                </span>
                <span className="text-xs leading-4 text-text-secondary">
                  {t("identHint")}
                </span>
              </Field>
              {dialog.kind === "add" && (
                <p className="m-0 rounded-lg bg-subtle px-4 py-3 text-sm leading-5 text-text-secondary">
                  {t("newCompanyHint")}
                </p>
              )}
            </>
          ) : (
            <>
              {dialog.tab === "staff" && (
                <Field label={t("columns.role")} required>
                  <SelectInput
                    value={roleId}
                    onChange={(event) =>
                      setRoleId(event.target.value as Person["role"])
                    }
                    disabled={!person?.companyId}
                  >
                    {["admin", "manager", "handler", "analyst"].map((role) => (
                      <option key={role} value={role}>
                        {t(`roles.${role}`)}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              )}
              <Field label={t("columns.status")}>
                <SelectInput
                  value={status}
                  onChange={(event) =>
                    setStatus(
                      event.target.value === "disabled" ? "disabled" : "active",
                    )
                  }
                >
                  <option value="active">{t("status.active")}</option>
                  <option value="disabled">{t("status.disabled")}</option>
                </SelectInput>
              </Field>
              <p className="m-0 text-sm leading-5 text-text-secondary">
                {t(
                  dialog.tab === "staff" ? "staffEditHint" : "customerEditHint",
                )}
              </p>
            </>
          )}
        </>
        {saveError && (
          <p role="alert" className="text-danger">
            {saveError}
          </p>
        )}
        <div className="flex justify-end gap-3 mobile:flex-col-reverse">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="min-h-12 cursor-pointer rounded-md border border-input-border bg-surface px-6 py-3 font-semibold hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
          >
            {t("cancel")}
          </button>
          <Button type="submit" disabled={busy}>
            {t("save")}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
