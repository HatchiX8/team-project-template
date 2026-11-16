/*
 * 銜接 HTTP Client 與登入狀態：lib 不知道 Store 與換票 API，由登入流程在啟動時註冊。
 * 尚未註冊時，請求不帶 Token，401 也不換票。
 */
export type HttpAuthHandlers = {
  getAccessToken: () => string | null;
  /** 換票成功時回傳；失敗時 reject。 */
  refreshAccessToken: () => Promise<void>;
  /** refresh 無效、重試後仍 401，或帳號不可登時呼叫，由使用端導向登入流程。 */
  onAuthFailed: () => void;
};

let handlers: HttpAuthHandlers | undefined;
let refreshing: Promise<void> | undefined;

export function configureHttpAuth(next: HttpAuthHandlers): void {
  handlers = next;
}

export function getHttpAuthHandlers(): HttpAuthHandlers | undefined {
  return handlers;
}

// 同時多個請求收到 401 時只換票一次，其他請求等待同一個結果。
export function refreshAccessTokenOnce(
  current: HttpAuthHandlers,
): Promise<void> {
  refreshing ??= current.refreshAccessToken().finally(() => {
    refreshing = undefined;
  });
  return refreshing;
}
