# lineAuth — 換票 API

> 定義 `POST /api/auth/refresh` 的 Request、Response、錯誤碼與行為約定，供前端在 access 過期或頁面重新整理後換發新的 access token。
>
> **文件狀態：已核准。** 

## 適用範圍

適用於前端以 refresh cookie 換發新的 access token。驗證步驟以 [lineAuth 流程：短期 Token 過期與換票][lineauth-refresh] 為準，本文件只定義介面。refresh cookie 的設定見[登入 API][login-contract]。

## Endpoint

| 項目 | 內容 |
| --- | --- |
| Method | `POST` |
| Path | `/api/auth/refresh` |
| 身分驗證 | 不需要 access token；以 `refresh_token` cookie 驗證 |

## Request

- 不需要 body；送出的 body 一律忽略，不視為錯誤。
- 前端必須讓瀏覽器攜帶 cookie（axios 設定 `withCredentials`）。

## Response

HTTP 200。

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "user": {
      "id": "6f1c2b0e-0000-0000-0000-000000000000",
      "name": "李XX",
      "roleId": "handler",
      "companyName": "OO科技"
    }
  }
}
```

- 欄位意義與[登入 API][login-contract]的登入成功相同，但沒有 `result`。
- access token 內容規則同[登入 API：access token 內容][login-access-token]。
- 不重新設定 refresh cookie，也不延長其效期。

## Error Code

| 情況 | HTTP | `error.code` | `error.message` |
| --- | --- | --- | --- |
| 未攜帶 cookie、簽章錯誤、已過期、資料庫查無有效列或已撤銷 | 401 | `REFRESH_TOKEN_INVALID` | 登入已失效，請重新登入 |
| refresh 有效，但查無對應使用者、使用者已停用、未綁定或所屬公司非 `active` | 401 | `REFRESH_TOKEN_INVALID` | 登入已失效，請重新登入 |
| 超過全路由頻率限制 | 429 | `TOO_MANY_REQUESTS` | 請求過於頻繁，請稍後再試 |

- 換票失敗不清除 cookie；下次登入成功時覆蓋。
- 換票成功或失敗皆不寫 `login_records`。

## 行為約定

- 前端收到業務 API 的 401 `UNAUTHORIZED` 時，呼叫本 API 換票，成功後將新 access 存回記憶體並重試原請求（見 [lineAuth 流程][lineauth-refresh]）。
- 前端收到本 API 的 401 `REFRESH_TOKEN_INVALID` 時，結束登入狀態並導向登入流程。禁止再次觸發換票。
- 換票因連線失敗、500 或 429 等原因無法完成時，不視為登入失效：使用途中保留登入狀態並顯示錯誤，使用者可再操作一次；頁面重新整理時記憶體沒有 access，仍導向登入流程。
- 頁面重新整理後記憶體中沒有 access，前端可以先呼叫本 API 恢復登入狀態與使用者資料；失敗時導向登入流程。
- 本文件新增的錯誤碼必須同步加入前端語系檔（見[前端語系][web-localization]）。

## 關聯文件

- [lineAuth 流程][lineauth-refresh]：換票驗證步驟。
- [lineAuth 資料規則][lineauth-data-rules]：refresh JWT 規則。
- [登入 API][login-contract]：refresh cookie 設定與 access token 內容。
- [共用規範][conventions]：回應外層與共用錯誤碼。
- [前端語系][web-localization]：錯誤訊息對照。

[lineauth-refresh]: ../../modules/lineAuth/flows.md#短期-token-過期與換票前端-401-重試
[lineauth-data-rules]: ../../modules/lineAuth/data-rules.md
[login-contract]: ./login.md
[login-access-token]: ./login.md#access-token-內容
[conventions]: ../../project/conventions.md
[web-localization]: ../../../apps/web/docs/localization.md#錯誤訊息
