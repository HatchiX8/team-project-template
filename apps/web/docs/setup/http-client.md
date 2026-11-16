# 前端 HTTP Client

> 說明 Web 共用 axios 的入口、回應處理、錯誤型別，以及 access token 的攜帶與換票，供各功能統一呼叫 API。
>
> **文件狀態：已核准。** 2026-11-05 依目前實作、lineAuth 文件與工程師決策更新登入與換票內容，同日工程師重新核准。

## 適用範圍

適用於 `apps/web/src/lib/http` 與 `src/types/api.ts`。回應格式以[共用規範]為準，呼叫位置與狀態責任見[前端狀態管理]；網址與代理見[Web 環境設定]。

## 檔案責任

| 檔案 | 責任 |
| --- | --- |
| `src/lib/http/client.ts` | 建立單一 axios 實例、固定 `/api` 前綴、註冊攔截器並提供呼叫入口 |
| `src/lib/http/interceptors.ts` | axios request 路徑檢查與 Bearer 攜帶、response 外層拆封、失敗正規化與 401 換票重試 |
| `src/lib/http/auth.ts` | 銜接 HTTP Client 與登入狀態：註冊讀取 Token、換票與登入失效的函式，並讓同時發生的換票只執行一次 |
| `src/lib/http/error.ts` | 將失敗統一為 `HttpError` |
| `src/lib/http/index.ts` | HTTP 公開入口 |
| `src/types/api.ts` | 成功／失敗外層與分頁資料型別 |

## 呼叫方式

從 `@/lib/http`（或 `@/lib`）取得 `http` 與 `HttpError`。提供 `get`、`post`、`put`、`patch`、`delete`，回傳 `Promise<T>`；`post`、`put`、`patch` 的第二個參數為送出資料。

路徑使用 `/reports` 這類以單一 `/` 開頭的相對路徑，不重複加上 `/api`，也不傳完整網址、片段或離開 `/api` 範圍的路徑。HTTP Client 使用瀏覽器的同源 `/api`，不直接用於 Server Component、Route Handler 或 SSR 的伺服器端請求。

```ts
import { http } from "@/lib/http";

const controller = new AbortController();

// 以下僅示範已核准 API 的呼叫方式；本次未定義或建立此業務端點。
const data = await http.get<unknown>("/reports", {
  params: { page: 1, pageSize: 10 },
  signal: controller.signal,
});
```

`signal` 可由呼叫端的 `AbortController` 提供。設定另支援 `headers`、查詢參數與上傳／下載進度回呼；不開放覆寫 base URL、adapter、成功狀態判定或回應轉換。未強制指定 JSON Content-Type，讓瀏覽器可正確產生 FormData 的 multipart boundary。

同源 cookie 由瀏覽器自動攜帶；Client 不讀取 refresh cookie、不保存 Token、不將請求或錯誤原文寫入 Log，也未加入快取或自動通知。自動重試只有[登入與換票](#登入與換票)的一次重送。

## 回應與型別

所有 API 請求由同一個 axios 實例發送；`http.get/post/put/patch/delete` 是薄層型別入口，沒有使用 `fetch` 或另建 HTTP 傳輸。攔截器在實例建立時註冊一次，各 Feature 不另外註冊。

- Request interceptor 在 axios 送出前檢查相對路徑；登入流程已註冊且記憶體有 access token 時，加上 `Authorization: Bearer`。
- Response interceptor 驗證回應外層，將 `AxiosResponse.data` 替換成業務 `data`；呼叫入口只取出該值，保留 `Promise<T>` 介面。
- axios 拒絕的請求、HTTP 錯誤、連線失敗與取消，統一由 response rejection interceptor 轉為 `HttpError`；回應外層驗證失敗則直接丟出 `HttpError`。

- `{ success: true, data: T }` 只回傳 `data`，包含合法的 `null`、陣列與分頁物件。
- 成功外層缺少 `data`、回應非預期 JSON 外層等情況，視為 `invalid-response`，不把 HTML 或未拆封回應當成業務資料。
- `ApiSuccess<T>`、`ApiFailure`、`ApiResponse<T>` 與 `PaginatedData<T>` 放在 `@/types/api`。
- 泛型只宣告呼叫端預期型別，不驗證業務資料欄位；各功能應依核准的 Contract 定義 Request／Response，需要執行期驗證時由該功能處理。
- 此入口處理統一 JSON 外層；附件原始 Blob 或檔案下載尚未提供，不自行略過回應檢查。

## 錯誤處理

`HttpError` 提供 `code`、`status`、`kind` 與 `message`：

| 情況 | `kind` | `code`／`status` |
| --- | --- | --- |
| 符合失敗外層的 API 回應 | `api` | 保留後端 `code` 與 HTTP 狀態 |
| 無 HTTP 回應的連線失敗 | `network` | `UNKNOWN`；無狀態碼 |
| AbortController 或 axios 取消 | `canceled` | `UNKNOWN`；無狀態碼 |
| 外層格式不符、非 JSON 錯誤頁 | `invalid-response` | `UNKNOWN`；保留已取得的 HTTP 狀態 |
| 其他錯誤或錯誤路徑 | `unknown` | `UNKNOWN`；無狀態碼 |

取消時呼叫端可依 `kind === "canceled"` 略過錯誤提示。其餘畫面訊息依 `code` 查語系檔；對照不到時使用 `error.UNKNOWN`，見[前端語系]。Client 的錯誤分類與 `UNKNOWN` 是前端處理用途，不新增後端業務錯誤碼。

## 登入與換票

`AuthGate` 啟動時以 `configureHttpAuth` 註冊讀取 Token、換票與登入失效的函式；尚未註冊時，請求不帶 Token，401 也不換票。API 規則見[換票 API]與 [lineAuth 流程]。

Client 送出前不解析 access token，也不判斷是否過期，有效與否由 Server 判斷。收到回應後依下列順序處理：

1. 只有 `error.code` 為 `UNAUTHORIZED` 才進入換票；其他錯誤（含 `REFRESH_TOKEN_INVALID`、`LINE_TOKEN_INVALID`）直接丟給呼叫端，所以不會造成換票迴圈。
2. 同時有多個請求收到 `UNAUTHORIZED` 時，只換票一次，其他請求等待同一個結果。
3. 換票成功時，新的 access token 寫回 Store，原請求重送一次。
4. 換票回傳 `REFRESH_TOKEN_INVALID`，或重送後仍收到 `UNAUTHORIZED` 時，結束登入狀態；`AuthGate` 再導向登入頁並保留目標頁面。
5. 換票因連線失敗、500 或 429 等原因無法完成時，保留登入狀態，把錯誤丟給呼叫端顯示，使用者可再操作一次。
6. 帶 access token 的請求收到 `ACCOUNT_DISABLED`、`ACCOUNT_UNBOUND` 或 `COMPANY_INACTIVE` 時，不換票，結束登入狀態並導向登入頁。登入與綁定 API 不帶 access token，同樣的錯誤碼仍由各頁面處理。

頁面重新整理時記憶體沒有 access token，`AuthGate` 換票失敗一律導向登入頁，不區分原因。

Server 的受保護 API middleware 已實作，但目前沒有業務 API 掛上，所以上述換票重試尚未經真實業務 API 觸發。

## 關聯文件

- [共用規範]：API 外層、錯誤與分頁格式
- [前端狀態管理]：API 呼叫與狀態責任
- [前端語系]：錯誤訊息對照
- [Web 環境設定]：同源 API 與開發代理
- [系統架構]：身分驗證方向
- [API Contract 目錄]：核准契約來源
- [lineAuth 流程]：登入與換票流程
- [換票 API]：換票的介面與錯誤碼

[共用規範]: ../../../../docs/project/conventions.md
[前端狀態管理]: ../state-management.md
[前端語系]: ../localization.md#錯誤訊息
[Web 環境設定]: ./environment.md
[系統架構]: ../../../../docs/project/architecture.md#身分驗證
[API Contract 目錄]: ../../../../docs/api-contracts/README.md
[lineAuth 流程]: ../../../../docs/modules/lineAuth/flows.md
[換票 API]: ../../../../docs/api-contracts/lineAuth/refresh.md
