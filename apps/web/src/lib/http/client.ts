/*
 * 共用 API 呼叫入口：所有方法都交給同一個 axios 實例發送。
 * 路徑檢查、回應拆封與錯誤轉換由 interceptors.ts 處理，這裡只組裝請求。
 * 此入口使用瀏覽器同源 /api，不用於 SSR；Token 與換票由登入流程透過 auth.ts 註冊。
 */
import axios from "axios";
import type { AxiosRequestConfig, Method } from "axios";

import { registerHttpInterceptors } from "@/lib/http/interceptors";

// 僅開放功能端需要的設定，不允許覆寫來源、adapter 或共用回應處理。
// signal 用於 AbortController 取消；params 保留 unknown，避免把 axios 的 any 傳出。
export type HttpRequestConfig = Pick<
  AxiosRequestConfig<unknown>,
  "headers" | "signal"
> & {
  params?: Record<string, unknown>;
};

// 不匯出原始實例，避免功能端繞過公開入口改寫 defaults 或重複註冊攔截器。
// 例如傳入 /users，實際送出 /api/users；同源 cookie 由瀏覽器自動攜帶。
const client = axios.create({ baseURL: "/api", withCredentials: true });
registerHttpInterceptors(client);

// T 是預期回傳的業務資料型別，D 是送出的資料型別；兩者都不代表執行期驗證。
// JSON 資料交由 axios 編碼；此入口不提供檔案傳輸能力。
function sendRequest<T, D = unknown>(
  method: Method,
  url: string,
  data: D | undefined,
  config: HttpRequestConfig | undefined,
) {
  return client.request<T>({
    headers: config?.headers,
    params: config?.params,
    signal: config?.signal,
    method,
    url,
    data,
  });
}

async function request<T, D = unknown>(
  method: Method,
  url: string,
  data?: D,
  config?: HttpRequestConfig,
): Promise<T> {
  const response = await sendRequest<T, D>(method, url, data, config);
  // 回應攔截器已把 { success: true, data: T } 拆封，此處取得的就是 T。
  // 失敗則沿 Promise rejection 傳出 HttpError，由呼叫端決定畫面處理。
  return response.data;
}

// 所有入口共用認證、錯誤處理及 401 換票。
export const http = {
  get<T = unknown>(url: string, config?: HttpRequestConfig): Promise<T> {
    return request<T>("GET", url, undefined, config);
  },
  post<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: HttpRequestConfig,
  ): Promise<T> {
    return request<T, D>("POST", url, data, config);
  },
  put<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: HttpRequestConfig,
  ): Promise<T> {
    return request<T, D>("PUT", url, data, config);
  },
  patch<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: HttpRequestConfig,
  ): Promise<T> {
    return request<T, D>("PATCH", url, data, config);
  },
  delete<T = unknown>(url: string, config?: HttpRequestConfig): Promise<T> {
    return request<T>("DELETE", url, undefined, config);
  },
};
