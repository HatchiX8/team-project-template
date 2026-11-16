"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/common/button";

const fieldClass =
  "w-full min-w-0 rounded-md border border-input-border bg-surface px-4 py-3 text-base leading-6 text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring aria-invalid:border-danger aria-invalid:shadow-[inset_0_0_0_1px_var(--color-danger)]";

const outlineClass =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-md border border-input-border bg-surface px-6 py-3 text-base leading-6 font-semibold text-text-primary hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

export function RejectDialog({
  open,
  code,
  onClose,
  onConfirm,
}: {
  open: boolean;
  code?: string;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const t = useTranslations("reports");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const reasonId = useId();
  const [reason, setReason] = useState("");
  const [invalid, setInvalid] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setReason("");
      setInvalid(false);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  function cancel() {
    dialogRef.current?.close();
    onClose();
  }

  function confirm() {
    const next = reason.trim();
    if (!next) {
      setInvalid(true);
      return;
    }
    dialogRef.current?.close();
    onConfirm(next);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-110 max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl border border-border bg-surface p-6 text-text-primary shadow-xl backdrop:bg-overlay"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={titleId} className="m-0 text-xl leading-7 font-bold text-primary-900">
          {t("reject.title")}
        </h2>
        <p className="m-0 text-sm leading-5 text-text-secondary">
          {code
            ? t("reject.descriptionWithCode", { code })
            : t("reject.description")}
        </p>
      </div>
      <label htmlFor={reasonId} className="mt-4 flex items-center gap-2 font-semibold">
        <span>{t("reject.reason")}</span>
        <span className="inline-flex h-5 items-center rounded-full bg-danger-bg px-2 text-xs font-medium text-danger">
          {t("required")}
        </span>
      </label>
      <textarea
        id={reasonId}
        rows={4}
        maxLength={200}
        value={reason}
        aria-invalid={invalid}
        placeholder={t("reject.placeholder")}
        onChange={(event) => {
          setReason(event.target.value);
          setInvalid(false);
        }}
        className={`mt-2 ${fieldClass}`}
      />
      {invalid && (
        <p className="mt-2 text-sm text-danger">{t("reject.required")}</p>
      )}
      <div className="mt-4 flex justify-end gap-3">
        <button type="button" onClick={cancel} className={outlineClass}>
          {t("cancel")}
        </button>
        <Button onClick={confirm}>{t("reject.confirm")}</Button>
      </div>
    </dialog>
  );
}
