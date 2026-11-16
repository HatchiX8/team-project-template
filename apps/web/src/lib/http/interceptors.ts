/*
 * axios 共用攔截器：請求送出前檢查路徑，收到回應後拆封或轉成統一錯誤。
 * 僅由 client.ts 在建立實例時註冊，不由各 Feature 或元件自行呼叫。
 */
import axios from "axios";
import type {
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";

import { getHttpAuthHandlers, refreshAccessTokenOnce } from "@/lib/http/auth";
import { HttpError, isApiFailure, toHttpError } from "@/lib/http/error";

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  authRetried?: boolean;
};

// access 有效但帳號不可登；換票沒有幫助，要回到登入流程重新判斷。
const ACCOUNT_REJECTED_CODES = new Set([
  "ACCOUNT_DISABLED",
  "ACCOUNT_UNBOUND",
  "COMPANY_INACTIVE",
]);

async function readBlobError(blob: unknown): Promise<unknown> {
  if (
    !(blob instanceof Blob) ||
    !/^application\/json(?:\s*;|$)/iu.test(blob.type)
  ) {
    return undefined;
  }

  try {
    return JSON.parse(await blob.text());
  } catch {
    return undefined;
  }
}

// 檔案請求保留 Blob 與標頭，JSON 請求沿用共用外層檢查。
async function unwrapResponse(
  response: AxiosResponse<unknown>,
): Promise<AxiosResponse<unknown>> {
  const isDownload = response.config.responseType === "blob";
  const body = isDownload ? await readBlobError(response.data) : response.data;

  // 即使後端誤以 2xx 傳回 success:false，也不把失敗內容交給畫面當成成功資料。
  if (isApiFailure(body)) {
    throw new HttpError(body.error.message, {
      code: body.error.code,
      status: response.status,
      kind: "api",
    });
  }

  if (isDownload) return response;

  // data 可以為 null，但必須實際存在；HTML 錯誤頁或缺欄位的 JSON 不會通過。
  // 此處只驗外層，不驗證各功能自己的 data 欄位結構。
  if (
    typeof body !== "object" ||
    body === null ||
    !("success" in body) ||
    body.success !== true ||
    !("data" in body) ||
    !Object.hasOwn(body, "data")
  ) {
    throw new HttpError("API 回應格式不符合共用規範", {
      status: response.status,
      kind: "invalid-response",
    });
  }

  // 保留 AxiosResponse 結構，僅拆除 data 外層；泛型不代替業務欄位驗證。
  response.data = body.data;
  return response;
}

// 這個函式本身不做重複註冊判斷；client.ts 只在建立單一實例時呼叫一次。
export function registerHttpInterceptors(client: AxiosInstance): void {
  client.interceptors.request.use((config) => {
    const url = config.url ?? "";

    // 只接受 /reports 這類路徑，拒絕完整網址、//host、反斜線與 URL fragment。
    if (!/^\/(?!\/)/u.test(url) || /[\\#]/u.test(url)) {
      throw new HttpError("API 路徑必須以單一 / 開頭", { kind: "unknown" });
    }

    // localhost 只用來解析路徑，不會發出請求；正規化後檢查 .. 等跳脫路徑。
    const pathname = new URL(`/api${url}`, "http://localhost").pathname;
    if (!pathname.startsWith("/api/")) {
      throw new HttpError("API 路徑不得離開 /api 範圍", { kind: "unknown" });
    }

    const accessToken = getHttpAuthHandlers()?.getAccessToken();
    if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);

    return config;
  });

  // 非 2xx、網路失敗、取消或 request interceptor 的拒絕，都在 rejection 分支正規化。
  // unwrapResponse 自己丟出的錯誤已是 HttpError，會直接往呼叫端傳遞。
  client.interceptors.response.use(unwrapResponse, async (error: unknown) => {
    const axiosError = axios.isAxiosError<unknown>(error) ? error : undefined;
    const config: RetriableRequestConfig | undefined = axiosError?.config;
    const body =
      config?.responseType === "blob"
        ? await readBlobError(axiosError?.response?.data)
        : undefined;
    const httpError = toHttpError(error, body);
    const handlers = getHttpAuthHandlers();

    if (!handlers || !config) throw httpError;

    // 登入與綁定 API 也有這些錯誤碼，但不帶 access，由各頁面自行處理。
    if (
      ACCOUNT_REJECTED_CODES.has(httpError.code) &&
      config.headers.has("Authorization")
    ) {
      handlers.onAuthFailed();
      throw httpError;
    }

    // 只有業務 API 的 UNAUTHORIZED 才換票；登入與換票 API 的 401 使用各自的錯誤碼，
    // 不會進入這裡，也就不會造成換票迴圈。
    if (httpError.code !== "UNAUTHORIZED") throw httpError;
    if (config.authRetried) {
      handlers.onAuthFailed();
      throw httpError;
    }

    try {
      await refreshAccessTokenOnce(handlers);
    } catch (refreshError) {
      const refreshHttpError = toHttpError(refreshError);
      // 只有 refresh 無效才算登入失效；連線失敗、500、429 保留登入狀態，讓使用者再試一次。
      if (refreshHttpError.code !== "REFRESH_TOKEN_INVALID") {
        throw refreshHttpError;
      }
      handlers.onAuthFailed();
      throw httpError;
    }
    const retryConfig: RetriableRequestConfig = { ...config, authRetried: true };
    return client.request(retryConfig);
  });
}
