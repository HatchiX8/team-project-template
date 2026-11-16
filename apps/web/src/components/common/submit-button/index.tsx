import { Button } from "@/components/common/button";
import type { ButtonProps } from "@/components/common/button";

export type SubmitButtonProps = ButtonProps & {
  isPending: boolean;
  pendingLabel: string;
};

/** 使用端提供語系文字與提交狀態；按鈕本身不執行 API。 */
export function SubmitButton({
  isPending,
  pendingLabel,
  disabled,
  children,
  type = "submit",
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      {...props}
      type={type}
      disabled={disabled || isPending}
      aria-busy={isPending}
    >
      {isPending ? pendingLabel : children}
    </Button>
  );
}
