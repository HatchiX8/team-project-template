import type { ComponentPropsWithRef } from "react";

import { fieldClassName } from "@/components/common/input/field-class";

export type SelectInputProps = ComponentPropsWithRef<"select">;

/** 原生下拉選單加上自訂箭頭；選項以 option 作為 children 傳入。 */
export function SelectInput({
  className = "",
  children,
  ...props
}: SelectInputProps) {
  return (
    <div className={["relative w-full min-w-0", className].join(" ")}>
      <select
        {...props}
        className={[fieldClassName, "cursor-pointer appearance-none pr-10"].join(" ")}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-text-secondary"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>
  );
}
