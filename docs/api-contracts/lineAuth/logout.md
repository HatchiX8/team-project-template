# lineAuth — 登出 API

> 定義 `POST /api/auth/logout` 的 Request、Response、錯誤碼與行為約定，供 Web 與 Server 實作登出。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策新增，同日工程師核准。

## 適用範圍

適用於已登入的使用者從頁首頭像選單登出。Server 的處理步驟以 [lineAuth 流程：登出][lineauth-logout] 為準，本文件只定義介面；登出後的畫面處理見[前端路由：登出][web-routing-logout]。

## Endpoint

| 項目 | 內容 |
| --- | --- |
| Method | `POST` |
| Path | `/api/auth/logout` |
| 身分驗證 | 不需要 access token；只依 `refresh_token` cookie 處理 |

## Request

- 不需要 body；送出的 body 一律忽略，不視為錯誤。
- 前端必須讓瀏覽器攜帶 cookie（axios 設定 `withCredentials`）。

## Response

HTTP 200，並以 Set-Cookie 清除 refresh token（見 [清除 cookie](#清除-cookie)）。

```json
{
  "success": true,
  "data": null
}
```

下列情況都回傳相同結果，因為使用者都已是登出狀態：

| 請求 | Server 處理 |
| --- | --- |
| cookie 對應的 refresh 有效 | 撤銷該筆 refresh，清除 cookie |
| 未攜帶 cookie | 清除 cookie |
| cookie 查無對應的 refresh | 清除 cookie |
| cookie 對應的 refresh 已過期或已撤銷 | 不寫入資料庫，清除 cookie |

## 清除 cookie

名稱與屬性必須和[登入 API：refresh cookie][login-cookie] 設定時相同，瀏覽器才會清除同一個 cookie：

```text
Set-Cookie: refresh_token=; HttpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=0
```

## Error Code

| 情況 | HTTP | `error.code` | `error.message` |
| --- | --- | --- | --- |
| 超過全路由頻率限制 | 429 | `TOO_MANY_REQUESTS` | 請求過於頻繁，請稍後再試 |
| 資料庫錯誤等未預期例外 | 500 | 依[全域錯誤處理][server-error-handling] | 依[全域錯誤處理][server-error-handling] |

- 任何錯誤都禁止清除 cookie；使用者維持登入，可以再試一次。
- 本 API 不回傳 401，所以前端不會因登出觸發換票。

## 行為約定

- 只撤銷 cookie 對應的那一筆 refresh，不撤銷同一使用者的其他列。
- 本 API 不寫 `login_records`，也不連結或取消圖文選單。
- 已簽發的 access token 不會被撤銷；限制見 [lineAuth 流程：登出][lineauth-logout]。
- 前端收到成功回應後，依[前端路由：登出][web-routing-logout]處理；收到錯誤時維持登入狀態並顯示訊息。

## 關聯文件

- [lineAuth 流程：登出][lineauth-logout]：Server 處理步驟與限制。
- [lineAuth 資料規則][lineauth-data-rules]：refresh 規則。
- [lineAuth 權限][lineauth-permissions]：登出的對象與結果。
- [登入 API][login-cookie]：refresh cookie 的屬性。
- [前端路由：登出][web-routing-logout]：登出後的畫面處理。
- [共用規範][conventions]：回應外層、HTTP 狀態碼與共用錯誤碼。
- [`refresh_tokens` schema][refresh-tokens-schema]：refresh 底帳。

[lineauth-logout]: ../../modules/lineAuth/flows.md#登出
[lineauth-data-rules]: ../../modules/lineAuth/data-rules.md
[lineauth-permissions]: ../../modules/lineAuth/permissions.md
[login-cookie]: ./login.md#refresh-cookie
[web-routing-logout]: ../../../apps/web/docs/routing.md#登出
[conventions]: ../../project/conventions.md
[server-error-handling]: ../../../apps/server/src/shared/README.md
[refresh-tokens-schema]: ../../schemas/refresh_tokens.md
