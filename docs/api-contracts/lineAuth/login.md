# lineAuth — 登入 API

> 定義 `POST /api/auth/login` 的 Request、Response、錯誤碼與行為約定，供 Web 與 Server 實作 LIFF 登入。
>
> **文件狀態：已核准。**

## 適用範圍

適用於使用者從 LINE App 或瀏覽器以 LIFF 取得 ID token 後，向 Server 登入。登入判斷順序、發票與副作用規則以 [lineAuth 流程：正常流程（登入）][lineauth-login] 為準，本文件只定義介面。

不適用：

- 換票，見[換票 API][refresh-contract]。
- 綁定前查詢公司，見[綁定前查詢公司 API][bind-lookup-contract]；綁定，見[綁定 API][bind-contract]。
- 登出，見[登出 API][logout-contract]。

另定義受保護 API 在 access 有效、但帳號不可登時的錯誤碼，因為這些錯誤碼與登入共用，見[受保護 API 的帳號狀態拒絕](#受保護-api-的帳號狀態拒絕)。

## Endpoint

| 項目         | 內容                                                         |
| ------------ | ------------------------------------------------------------ |
| Method       | `POST`                                                       |
| Path         | `/api/auth/login`                                            |
| 身分驗證     | 不需要 access token；以 body 的 LIFF ID token 證明 LINE 身分 |
| Content-Type | `application/json`                                           |

## Request

```json
{
  "idToken": "eyJhbGciOi..."
}
```

| 欄位      | 型別   | 必填 | 說明                            |
| --------- | ------ | ---- | ------------------------------- |
| `idToken` | string | 是   | 前端以 LIFF SDK 取得的 ID token |

### 驗證條件

- `idToken` 必須是字串；不執行 `trim`。
- `idToken` 長度必須為 1～4096 字元。
- `idToken` 必須以 `.` 分隔為三段，且每段不為空。
- 未定義的欄位一律忽略，不視為錯誤。
- 不符合上述任一條件時，回傳 400 `INVALID_REQUEST`；不呼叫 LINE 驗證，也不寫 `login_records`。

## Response

成功回應的 `data.result` 只有下列三種值。

| `result`             | 說明                               | 發 Token |
| -------------------- | ---------------------------------- | -------- |
| `LOGGED_IN`          | 登入成功                           | 是       |
| `BINDING_REQUIRED`   | 尚無帳號，需要首次綁定             | 否       |
| `REBINDING_REQUIRED` | 帳號的所屬公司已清空，需要重新綁定 | 否       |

### 登入成功

HTTP 200，並以 Set-Cookie 設定 refresh token（見 [refresh cookie](#refresh-cookie)）。

```json
{
  "success": true,
  "data": {
    "result": "LOGGED_IN",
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

| 欄位               | 型別   | 說明                                                                                 |
| ------------------ | ------ | ------------------------------------------------------------------------------------ |
| `accessToken`      | string | access JWT，效期 5 分鐘；前端存在記憶體，以 `Authorization: Bearer` 攜帶             |
| `user.id`          | string | `users.id`（UUID）                                                                   |
| `user.name`        | string | `users.name`；只存姓名，不含公司                                                     |
| `user.roleId`      | string | `users.role_id`，供前端決定選單與首頁                                                |
| `user.companyName` | string | 所屬公司的顯示名稱，來源為 `companies.display_name`；前端顯示為「公司顯示名稱-姓名」 |

- refresh token 不出現在 body 中。
- 登入成功時所屬公司必定存在且為 `active`，`user.companyName` 不為 `null`。
- `user` 每次由資料庫即時讀取；公司顯示名稱變更後，下次登入或換票即取得新值。

### 需要首次綁定、需要重新綁定

HTTP 200；不帶 Token，也不設定或清除 cookie。

```json
{ "success": true, "data": { "result": "BINDING_REQUIRED" } }
```

```json
{ "success": true, "data": { "result": "REBINDING_REQUIRED" } }
```

## Error Code

| 情況                                                  | HTTP | `error.code`              | `error.message`                        | `login_records`    |
| ----------------------------------------------------- | ---- | ------------------------- | -------------------------------------- | ------------------ |
| Request 不符驗證條件                                  | 400  | `INVALID_REQUEST`         | 請求資料格式錯誤                       | 不寫               |
| ID token 驗證失敗（過期、遭竄改或非本系統 LIFF 簽發） | 401  | `LINE_TOKEN_INVALID`      | LINE 登入已失效，請重新登入            | failed             |
| 無法連線 LINE 驗證 API 或逾時                         | 500  | `LINE_VERIFY_UNAVAILABLE` | LINE 服務暫時無法使用，請稍後再試      | failed             |
| 帳號已停用                                            | 403  | `ACCOUNT_DISABLED`        | 帳號已停用，請聯絡系統管理員           | failed             |
| 所屬公司不存在或非 `active`                           | 403  | `COMPANY_INACTIVE`        | 所屬公司目前無法使用，請聯絡系統管理員 | failed             |
| 超過全路由頻率限制                                    | 429  | `TOO_MANY_REQUESTS`       | 請求過於頻繁，請稍後再試               | 依 [accessRecords] |

- 單次請求只回一種結果；檢查順序依 [lineAuth 流程：正常流程（登入）][lineauth-login]。
- 寫入 failed `login_records` 時，`fail_reason` 使用同一個錯誤碼，格式為 `錯誤代碼：文字簡述`，例如 `ACCOUNT_DISABLED：帳號已停用`（見 [accessRecords]）。
- `error.message` 為預設訊息；前端依 `error.code` 查[前端語系][web-localization]顯示。

```json
{
  "success": false,
  "error": {
    "code": "ACCOUNT_DISABLED",
    "message": "帳號已停用，請聯絡系統管理員"
  }
}
```

## refresh cookie

登入成功時，Server 必須以下列屬性設定 refresh token：

```text
Set-Cookie: refresh_token=<JWT>; HttpOnly; Secure; SameSite=Strict; Path=/api/auth; Max-Age=259200
```

| 屬性       | 值                 | 說明                                         |
| ---------- | ------------------ | -------------------------------------------- |
| 名稱       | `refresh_token`    |                                              |
| `HttpOnly` | 開啟               | 前端 JavaScript 不可讀取                     |
| `Secure`   | 開啟，所有環境皆同 | 本機 `http://localhost` 由瀏覽器視為安全來源 |
| `SameSite` | `Strict`           | Web 與 API 同網域，不受影響                  |
| `Path`     | `/api/auth`        | 只隨登入相關 API 傳送                        |
| `Max-Age`  | `259200`（3 天）   | 與 `refresh_tokens.expires_at` 一致          |

- 回傳 `BINDING_REQUIRED`、`REBINDING_REQUIRED` 或任何錯誤時，禁止設定或清除 cookie。

## access token 內容

- access JWT 必須包含 `userId` 與 `roleId`，效期 5 分鐘。
- Token 內容只供 Server 使用；前端禁止解析 access token，使用者資料一律讀取 Response 的 `user`。
- 授權仍以資料庫為準，見 [lineAuth 流程：受保護 API 與 middleware][lineauth-middleware]。

## 受保護 API 的帳號狀態拒絕

access 有效且 middleware 查到帳號時，依下列順序檢查帳號是否可登入，回傳第一個符合的錯誤。流程見 [lineAuth 流程：受保護 API 與 middleware][lineauth-middleware]。

| 順序 | 情況                        | HTTP | `error.code`       | `error.message`                        |
| ---- | --------------------------- | ---- | ------------------ | -------------------------------------- |
| 1    | 帳號已停用                  | 403  | `ACCOUNT_DISABLED` | 帳號已停用，請聯絡系統管理員           |
| 2    | 帳號未綁定公司              | 403  | `ACCOUNT_UNBOUND`  | 帳號尚未綁定公司，請重新綁定           |
| 3    | 所屬公司不存在或非 `active` | 403  | `COMPANY_INACTIVE` | 所屬公司目前無法使用，請聯絡系統管理員 |

- access 無效、過期，或有效但查無帳號時，回 401 `UNAUTHORIZED`，前端依既有流程換票。
- 前端在帶 access 的請求收到本節的錯誤時，禁止觸發換票，並結束登入狀態、導向登入流程，由登入判斷顯示停用訊息或引導重新綁定。

## 行為約定

- 登入成功時，Server 新建一筆 `refresh_tokens`（不撤銷該使用者其他有效 refresh，允許多台裝置同時登入），再設定 cookie，並寫入 success `login_records`；`login_records` 寫入失敗不阻斷回應（見 [lineAuth 流程][lineauth-login]）。
- 圖文選單的連結與取消依 [lineAuth 流程：圖文選單切換][lineauth-rich-menu]；LINE API 失敗不影響本 API 的回應。
- 前端收到本 API 的 401 `LINE_TOKEN_INVALID` 時，禁止觸發換票，應重新以 LIFF 取得 LINE 身分後再登入。
- 前端收到 `BINDING_REQUIRED` 或 `REBINDING_REQUIRED` 時，依[前端路由：登入與導頁規則][web-routing-login]導向綁定。
- 本文件新增的錯誤碼必須同步加入前端語系檔（見[前端語系][web-localization]）。

## 關聯文件

- [lineAuth 流程][lineauth-flows]：登入判斷、發票、圖文選單與登入紀錄。
- [lineAuth 資料規則][lineauth-data-rules]：Token 規則。
- [lineAuth 權限][lineauth-permissions]：可否發票。
- [換票 API][refresh-contract]：access 過期後換發。
- [登出 API][logout-contract]：撤銷 refresh 並清除 cookie。
- [共用規範][conventions]：回應外層、HTTP 狀態碼與共用錯誤碼。
- [accessRecords]：`login_records` 與 `fail_reason` 格式。
- [前端路由][web-routing-login]：登入結果的導頁。
- [前端語系][web-localization]：錯誤訊息對照。
- [`companies` schema][companies-schema]：公司資料。

[lineauth-flows]: ../../modules/lineAuth/flows.md
[lineauth-login]: ../../modules/lineAuth/flows.md#正常流程登入
[lineauth-middleware]: ../../modules/lineAuth/flows.md#受保護-api-與-middleware
[lineauth-rich-menu]: ../../modules/lineAuth/flows.md#圖文選單切換
[lineauth-data-rules]: ../../modules/lineAuth/data-rules.md
[lineauth-permissions]: ../../modules/lineAuth/permissions.md
[refresh-contract]: ./refresh.md
[logout-contract]: ./logout.md
[bind-lookup-contract]: ./bind-lookup.md
[bind-contract]: ./bind.md
[conventions]: ../../project/conventions.md
[accessRecords]: ../../modules/accessRecords/data-rules.md
[companies-schema]: ../../schemas/companies.md
[web-routing-login]: ../../../apps/web/docs/routing.md#登入與導頁規則
[web-localization]: ../../../apps/web/docs/localization.md#錯誤訊息
