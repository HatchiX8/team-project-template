import type { ComponentPropsWithRef } from "react";

import { fieldClassName } from "@/components/common/input/field-class";

export type TextInputProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
  type?: "text" | "search" | "email" | "tel" | "url" | "password";
};

/** 單行文字輸入框；標籤、提示與錯誤訊息由使用端組合。 */
export function TextInput({
  className = "",
  type = "text",
  ...props
}: TextInputProps) {
  return (
    <input
      {...props}
      type={type}
      className={[fieldClassName, className].join(" ")}
    />
  );
}
