"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

const linkBaseClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:text-disabled-text disabled:hover:bg-transparent";
export const linkClass = `${linkBaseClass} text-primary hover:bg-subtle-hover`;
export const dangerLinkClass = `${linkBaseClass} text-danger hover:bg-danger-bg`;
const outlineBaseClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-input-border bg-surface px-5 py-3 font-semibold enabled:hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:border-disabled-border disabled:text-disabled-text";
export const outlineClass = `${outlineBaseClass} text-text-primary`;
export const dangerOutlineClass = `${outlineBaseClass} text-danger`;
export const textareaClass =
  "min-h-28 w-full resize-y rounded-md border border-input-border bg-surface px-4 py-3 text-base text-text-primary scheme-light placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring aria-invalid:border-danger disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled-bg disabled:text-disabled-text";

export function Field({
  label,
  required,
  requiredLabel,
  children,
}: {
  label: string;
  required?: boolean;
  requiredLabel?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-2">
      <span className="flex flex-wrap items-center gap-2 font-semibold">
        {label}
        {required && (
          <span className="rounded-full bg-danger-bg px-2 py-0.5 text-xs font-medium text-danger">
            {requiredLabel}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

export function Errors({
  id,
  messages,
}: {
  id: string;
  messages?: readonly string[];
}) {
  if (!messages?.length) return null;
  return (
    <span id={id} role="alert">
      {messages?.map((message, index) => (
        <span key={index} className="block text-sm text-danger">
          {message}
        </span>
      ))}
    </span>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="m-0 rounded-lg bg-warning-bg px-4 py-3 text-sm leading-5 text-warning"
    >
      {children}
    </p>
  );
}

export function FormDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialog?.showModal();
    return () => {
      dialog?.close();
      trigger?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-lg max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl border border-divider bg-surface p-7 text-text-primary shadow-xl backdrop:bg-overlay max-md:p-5"
    >
      <h2 id={titleId} className="m-0 mb-5 text-xl font-bold text-primary-900">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
