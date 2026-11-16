/*
 * HTTP 錯誤模型與格式辨識：隔離 axios 的原始錯誤，提供呼叫端一致的判斷方式。
 * 畫面依 code 查語系訊息，依 kind 決定是否提示；此檔不顯示通知或寫入 Log。
 */
import axios from "axios";

import type { ApiFailure } from "@/types/api";

// api：有合法失敗外層；network：未取得 HTTP 回應；canceled：主動取消；
// invalid-response：取得回應但外層格式不符；unknown：其他例外或錯誤路徑。
export type HttpErrorKind =
  | "api"
  | "network"
  | "canceled"
  | "invalid-response"
  | "unknown";

// code 保留後端業務碼，沒有可用代碼時為 UNKNOWN；status 沒取得時不假造狀態碼。
// message 留作錯誤資訊，畫面仍應依 code 取得語系文字，不直接依賴此字串。
export class HttpError extends Error {
  readonly code: string;
  readonly status: number | undefined;
  readonly kind: HttpErrorKind;

  constructor(
    message: string,
    options: { code?: string; status?: number; kind: HttpErrorKind },
  ) {
    super(message);
    this.name = "HttpError";
    this.code = options.code ?? "UNKNOWN";
    this.status = options.status;
    this.kind = options.kind;
  }
}

// 執行期檢查 success:false 與 error.code/message，避免直接信任伺服器資料型別。
export function isApiFailure(value: unknown): value is ApiFailure {
  if (
    typeof value !== "object" ||
    value === null ||
    !("success" in value) ||
    value.success !== false ||
    !("error" in value) ||
    typeof value.error !== "object" ||
    value.error === null
  ) {
    return false;
  }

  return (
    "code" in value.error &&
    typeof value.error.code === "string" &&
    value.error.code.length > 0 &&
    "message" in value.error &&
    typeof value.error.message === "string"
  );
}

// 將任意 rejection 收斂成 HttpError；不保留可能夾帶憑證的原始 request/config。
export function toHttpError(error: unknown, responseBody?: unknown): HttpError {
  if (error instanceof HttpError) {
    // 已在路徑檢查或回應拆封時建立的錯誤，保留原本的分類與狀態。
    return error;
  }

  if (axios.isCancel(error)) {
    // 取消不當成連線異常，呼叫端可依 kind 略過錯誤提示。
    return new HttpError("請求已取消", { kind: "canceled" });
  }

  if (axios.isAxiosError<unknown>(error)) {
    const status = error.response?.status;
    const body = responseBody ?? error.response?.data;

    if (isApiFailure(body)) {
      // 有合法 API 外層時，優先保留後端代碼，包含 401、403、404 等失敗回應。
      return new HttpError(body.error.message, {
        code: body.error.code,
        status,
        kind: "api",
      });
    }

    // 有 response 卻不是合法失敗外層：格式錯誤；沒有 response：連線／傳輸失敗。
    return new HttpError("系統發生錯誤，請稍後再試", {
      status,
      kind: error.response ? "invalid-response" : "network",
    });
  }

  return new HttpError("系統發生錯誤，請稍後再試", { kind: "unknown" });
}
