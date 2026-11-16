"use client";

import { useEffect, useId, useRef } from "react";

import { Button, type ButtonProps } from "@/components/common/button";

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  confirmVariant?: ButtonProps["variant"];
  onCancel: () => void;
  onConfirm: () => void;
};

/** 原生 modal dialog 提供焦點限制及關閉後焦點還原；業務操作由 props 接入。 */
export function ConfirmDialog({
  open,
  title,
  description,
  cancelLabel,
  confirmLabel,
  confirmVariant = "primary",
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      cancelRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  function cancel() {
    dialogRef.current?.close();
    onCancel();
  }

  function confirm() {
    // 同步關閉後再通知使用端；同一個視窗不能連續確認兩次。
    if (!dialogRef.current?.open) return;
    dialogRef.current.close();
    onConfirm();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        cancel();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-lg max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl border border-border bg-surface p-6 text-text-primary shadow-xl backdrop:bg-overlay"
    >
      <h2 id={titleId} className="text-xl font-semibold wrap-break-word">
        {title}
      </h2>
      <p
        id={descriptionId}
        className="mt-3 wrap-break-word whitespace-pre-wrap text-text-secondary"
      >
        {description}
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button ref={cancelRef} onClick={cancel}>
          {cancelLabel}
        </Button>
        <Button variant={confirmVariant} onClick={confirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
