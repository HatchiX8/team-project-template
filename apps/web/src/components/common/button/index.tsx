import type { ComponentPropsWithRef, ReactNode } from "react";

export type ButtonProps = ComponentPropsWithRef<"button"> & {
  children: ReactNode;
  icon?: ReactNode;
  variant?: "primary" | "danger";
};

const variantClasses = {
  primary: [
    "border-primary-600 bg-primary bg-[radial-gradient(ellipse_at_top_left,var(--color-primary-600),transparent_70%)]",
    "shadow-[inset_0_1px_0_0_--alpha(var(--color-surface)/18%),0_2px_4px_0_--alpha(var(--color-primary-900)/12%)]",
    "enabled:hover:border-primary enabled:hover:bg-primary-hover enabled:active:bg-primary-pressed",
  ].join(" "),
  danger: [
    "border-danger bg-danger",
    "shadow-[inset_0_1px_0_0_--alpha(var(--color-surface)/18%),0_2px_4px_0_--alpha(var(--color-danger)/12%)]",
    "enabled:hover:border-danger-hover enabled:hover:bg-danger-hover enabled:active:border-danger-pressed enabled:active:bg-danger-pressed",
  ].join(" "),
};

/** 使用 config 的語意色彩；預設 primary，危險操作由使用端明確指定 danger。 */
export function Button({
  children,
  icon,
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={[
        "inline-flex min-h-12 max-w-full items-center justify-center gap-3 rounded-md border px-6 py-3",
        "text-base leading-6 font-semibold text-surface",
        variantClasses[variant],
        "cursor-pointer transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none",
        "enabled:active:shadow-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
        "disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled-bg disabled:bg-none disabled:text-disabled-text disabled:shadow-none",
        className,
      ].join(" ")}
    >
      {icon && (
        <span aria-hidden="true" className="flex shrink-0 items-center text-xl">
          {icon}
        </span>
      )}
      <span className="min-w-0 wrap-break-word">{children}</span>
    </button>
  );
}
