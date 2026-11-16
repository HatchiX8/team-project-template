# lineAuth — 綁定 API

> 定義 `POST /api/auth/bind` 的 Request、Response、錯誤碼與行為約定，供 Web 與 Server 實作首次綁定與重新綁定。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策更新 `bindingKey` 範例為 16 碼格式，同日工程師重新核准。先前版本：2026-11-04 依已核准的 [lineAuth 流程][lineauth-flows]、[資料規則][lineauth-data-rules]、[權限][lineauth-permissions]與工程師逐項決策整理；同日工程師核准。同日移除公司顯示名稱待確認的引用，工程師重新核准。

## 適用範圍

適用於首次綁定與重新綁定。兩者使用同一支 API，由 Server 依資料庫狀態分支，前端不另選路徑。寫入、角色與發票規則以 [lineAuth 流程：首次綁定][lineauth-first-bind]、[重新綁定][lineauth-rebind] 為準，本文件只定義介面。

不適用：

- 綁定前查詢公司，見[綁定前查詢公司 API][lookup-contract]。
- 已綁定使用者的登入，見[登入 API][login-contract]。

## Endpoint

| 項目 | 內容 |
| --- | --- |
| Method | `POST` |
| Path | `/api/auth/bind` |
| 身分驗證 | 不需要 access token；以 body 的 LIFF ID token 證明 LINE 身分 |
| Content-Type | `application/json` |

## 權限

| 對象 | 分支 | 可否綁定 |
| --- | --- | --- |
| 尚無 `users` 列 | 首次綁定 | 可 |
| `active` 且 `company_id` 為 `NULL` | 重新綁定 | 可 |
| 已可登入的已綁定使用者 | — | 不可（`ACCOUNT_ALREADY_BOUND`） |
| `disabled` | — | 不可（`ACCOUNT_DISABLED`） |

## Request

```json
{
  "idToken": "eyJhbGciOi...",
  "bindingKey": "k7Qm3XpT9wHdR4zN",
  "name": "李XX"
}
```

| 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- |
| `idToken` | string | 是 | 前端以 LIFF SDK 取得的 ID token |
| `bindingKey` | string | 是 | 使用者輸入的公司金鑰 |
| `name` | string | 首次綁定必填 | 使用者姓名；重新綁定時不需要，有送也忽略 |

### 驗證條件

- `idToken`、`bindingKey` 的條件同[綁定前查詢公司 API：驗證條件][lookup-validation]。
- `name` 有送時必須是字串。
- 未定義的欄位一律忽略，不視為錯誤。
- 不符合上述條件時，回傳 400 `INVALID_REQUEST`；不呼叫 LINE 驗證，也不寫 `login_records`。

### 姓名規則

- 只有首次綁定檢查：缺少、`trim` 後為空或超過 100 字元時，依檢查順序回傳 `NAME_INVALID`。
- 通過後，`users.name` 存 `trim` 後的值。
- 重新綁定時忽略 `name`，不檢查也不寫入。

## Response

首次綁定與重新綁定都回傳 HTTP 200，並以 Set-Cookie 設定 refresh token（屬性見[登入 API：refresh cookie][login-cookie]）。

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "user": {
      "id": "6f1c2b0e-0000-0000-0000-000000000000",
      "name": "李XX",
      "roleId": "user",
      "companyName": "OO科技"
    }
  }
}
```

- 欄位意義與[登入 API][login-contract]的登入成功相同，但沒有 `result`。
- access token 內容規則同[登入 API：access token 內容][login-access-token]。
- refresh token 不出現在 body 中。

## Error Code

依下表順序檢查，單次請求只回一種錯誤。

| 順序 | 情況 | HTTP | `error.code` | `error.message` | `login_records` |
| --- | --- | --- | --- | --- | --- |
| 0 | Request 不符驗證條件 | 400 | `INVALID_REQUEST` | 請求資料格式錯誤 | 不寫 |
| 1 | ID token 驗證失敗 | 401 | `LINE_TOKEN_INVALID` | LINE 登入已失效，請重新登入 | failed |
| 1 | 無法連線 LINE 驗證 API 或逾時 | 500 | `LINE_VERIFY_UNAVAILABLE` | LINE 服務暫時無法使用，請稍後再試 | failed |
| 2 | 帳號已停用 | 403 | `ACCOUNT_DISABLED` | 帳號已停用，請聯絡系統管理員 | 不寫 |
| 3 | 帳號已經綁定 | 403 | `ACCOUNT_ALREADY_BOUND` | 帳號已完成綁定 | 不寫 |
| 4 | 姓名無效（僅首次綁定） | 400 | `NAME_INVALID` | 請輸入 1～100 字的姓名 | 不寫 |
| 5 | 金鑰空白或查無公司 | 400 | `BINDING_KEY_INVALID` | 公司金鑰不正確，請確認後重新輸入 | 不寫 |
| 6 | 公司 `status` 非 `active` | 403 | `COMPANY_NOT_BINDABLE` | 此公司目前無法綁定，請聯絡系統管理員 | 不寫 |
| 7 | 預設角色不存在（僅首次綁定） | 500 | `DEFAULT_ROLE_MISSING` | 系統設定異常，請聯絡系統管理員 | 不寫 |
| — | 超過全路由頻率限制 | 429 | `TOO_MANY_REQUESTS` | 請求過於頻繁，請稍後再試 | 依 [accessRecords] |

- 任何錯誤都禁止發 Token，也禁止設定或清除 cookie。
- 寫入 failed `login_records` 時，`fail_reason` 使用同一個錯誤碼，格式為 `錯誤代碼：文字簡述`（見 [accessRecords]）。
- `error.message` 為預設訊息；前端依 `error.code` 查[前端語系][web-localization]顯示。

## 行為約定

- 綁定成功即完成登入：同時發 access token 與 refresh token，並寫入 success `login_records`；`login_records` 寫入失敗不阻斷回應。
- `users` 寫入與發票同成同敗；同一交易內不得只完成其中一項（見 [lineAuth 流程][lineauth-flows]）。
- 重新綁定依公司類型重設角色、可換公司、不改姓名，規則見 [lineAuth 流程：重新綁定][lineauth-rebind]。
- 同一 LINE 帳號同時送出兩次首次綁定時，觸發 `users.line_user_id` 唯一限制的請求回傳 403 `ACCOUNT_ALREADY_BOUND`。
- 圖文選單依 [lineAuth 流程：圖文選單切換][lineauth-rich-menu]，在資料庫寫入完成後才連結；LINE API 失敗不影響本 API 的回應。
- 前端收到 401 `LINE_TOKEN_INVALID` 時，禁止觸發換票，應重新以 LIFF 取得 LINE 身分。
- 本文件新增的錯誤碼必須同步加入前端語系檔（見[前端語系][web-localization]）。

## 關聯文件

- [lineAuth 流程][lineauth-flows]：綁定流程、失敗種類與登入紀錄。
- [lineAuth 資料規則][lineauth-data-rules]：綁定寫入與 Token 規則。
- [lineAuth 權限][lineauth-permissions]：可否發起綁定。
- [綁定前查詢公司 API][lookup-contract]：`bindingKey` 驗證條件。
- [登入 API][login-contract]：refresh cookie、access token 與 `user`。
- [共用規範][conventions]：回應外層、HTTP 狀態碼與共用錯誤碼。
- [accessRecords]：`login_records` 與 `fail_reason` 格式。
- [前端路由：綁定頁][web-routing-bind]：綁定步驟。
- [前端語系][web-localization]：錯誤訊息對照。
- [`users` schema][users-schema]：使用者。

[lineauth-flows]: ../../modules/lineAuth/flows.md
[lineauth-first-bind]: ../../modules/lineAuth/flows.md#正常流程首次綁定
[lineauth-rebind]: ../../modules/lineAuth/flows.md#正常流程重新綁定
[lineauth-rich-menu]: ../../modules/lineAuth/flows.md#圖文選單切換
[lineauth-data-rules]: ../../modules/lineAuth/data-rules.md
[lineauth-permissions]: ../../modules/lineAuth/permissions.md
[lookup-contract]: ./bind-lookup.md
[lookup-validation]: ./bind-lookup.md#驗證條件
[login-contract]: ./login.md
[login-cookie]: ./login.md#refresh-cookie
[login-access-token]: ./login.md#access-token-內容
[conventions]: ../../project/conventions.md
[accessRecords]: ../../modules/accessRecords/data-rules.md
[users-schema]: ../../schemas/users.md
[web-routing-bind]: ../../../apps/web/docs/routing.md#綁定頁
[web-localization]: ../../../apps/web/docs/localization.md#錯誤訊息
