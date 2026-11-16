import type { ComponentPropsWithRef } from "react";

import { fieldClassName } from "@/components/common/input/field-class";

export type DateInputProps = Omit<ComponentPropsWithRef<"input">, "type">;

/** 原生日期輸入框；value、min、max 使用 YYYY-MM-DD，不含時間與時區。 */
export function DateInput({ className = "", ...props }: DateInputProps) {
  return (
    <input
      {...props}
      type="date"
      className={[fieldClassName, className].join(" ")}
    />
  );
}
