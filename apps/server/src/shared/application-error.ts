type ExistingErrorKind = "invalid-input" | "not-found";

const defaultMessages = {
  unauthorized: "請先登入或重新登入",
  forbidden: "您沒有執行此操作的權限",
  "too-many-requests": "請求過於頻繁，請稍後再試",
} as const;

type DefaultErrorKind = keyof typeof defaultMessages;

export class ApplicationError extends Error {
  public readonly kind: ExistingErrorKind | DefaultErrorKind;

  // 既有錯誤仍由功能端提供訊息；新增分類可直接使用共用預設訊息。
  constructor(kind: ExistingErrorKind, message: string);
  constructor(kind: DefaultErrorKind, message?: string);
  constructor(
    kind: ExistingErrorKind | DefaultErrorKind,
    message?: string,
  ) {
    super(
      message ??
        (kind === "invalid-input" || kind === "not-found"
          ? undefined
          : defaultMessages[kind]),
    );
    this.kind = kind;
    this.name = "ApplicationError";
  }
}
