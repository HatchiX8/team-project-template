/** 三種輸入框共用的外框；錯誤狀態由使用端設定 aria-invalid 觸發。 */
export const fieldClassName = [
  "h-12 w-full min-w-0 rounded-md border border-input-border bg-surface px-4 text-base leading-6 text-text-primary scheme-light",
  "placeholder:text-text-secondary",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
  // 以內陰影補足 2px 錯誤框線，避免框線變粗推動內容。
  "aria-invalid:border-danger aria-invalid:shadow-[inset_0_0_0_1px_var(--color-danger)]",
  "disabled:cursor-not-allowed disabled:border-disabled-border disabled:bg-disabled-bg disabled:text-disabled-text disabled:shadow-none",
].join(" ");
