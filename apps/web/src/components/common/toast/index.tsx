"use client";

export type ToastProps = {
  kind: "success" | "error";
  message: string;
  closeLabel: string;
  onDismiss: () => void;
};

/** 純顯示元件：佇列與計時由版面容器管理。 */
export function Toast({ kind, message, closeLabel, onDismiss }: ToastProps) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      aria-atomic="true"
      className={[
        "flex items-start gap-3 rounded-lg border p-4 shadow-lg",
        kind === "error"
          ? "border-danger bg-danger-bg text-danger"
          : "border-success bg-success-bg text-success",
      ].join(" ")}
    >
      <p className="min-w-0 flex-1 wrap-break-word whitespace-pre-wrap">
        {message}
      </p>
      <button
        type="button"
        aria-label={closeLabel}
        onClick={onDismiss}
        className="min-h-11 min-w-11 shrink-0 cursor-pointer rounded-md border border-current px-2 text-sm hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
      >
        {closeLabel}
      </button>
    </div>
  );
}
