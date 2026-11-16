# lineAuth — 綁定前查詢公司 API

> 定義 `POST /api/auth/bind/lookup` 的 Request、Response、錯誤碼與行為約定，供綁定頁在送出綁定前確認公司金鑰對應的公司。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策更新 `bindingKey` 範例為 16 碼格式，同日工程師重新核准。先前版本：2026-11-04 依已核准的 [lineAuth 流程][lineauth-lookup]、[資料規則][lineauth-data-rules]、[權限][lineauth-permissions]與工程師逐項決策整理；同日工程師核准。同日依工程師決策新增 `company.displayName`，與 lineAuth 流程對齊，工程師重新核准。

## 適用範圍

適用於尚未綁定的使用者在綁定頁輸入公司金鑰後，查詢對應的公司。檢查順序與回傳內容以 [lineAuth 流程：綁定前查詢公司][lineauth-lookup] 為準，本文件只定義介面。

不適用：

- 送出綁定，見[綁定 API][bind-contract]。
- 登入，見[登入 API][login-contract]。

## Endpoint

| 項目 | 內容 |
| --- | --- |
| Method | `POST` |
| Path | `/api/auth/bind/lookup` |
| 身分驗證 | 不需要 access token；以 body 的 LIFF ID token 證明 LINE 身分 |
| Content-Type | `application/json` |

使用 `POST` 是為了讓公司金鑰放在 body，不出現在網址與存取紀錄中。

## 權限

| 對象 | 可否查詢 |
| --- | --- |
| 尚無 `users` 列（首次綁定） | 可 |
| `active` 且 `company_id` 為 `NULL`（重新綁定） | 可 |
| 已可登入的已綁定使用者 | 不可（`ACCOUNT_ALREADY_BOUND`） |
| `disabled` | 不可（`ACCOUNT_DISABLED`） |

第一階段不限制查詢次數，僅受全路由頻率限制。

## Request

```json
{
  "idToken": "eyJhbGciOi...",
  "bindingKey": "k7Qm3XpT9wHdR4zN"
}
```

| 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- |
| `idToken` | string | 是 | 前端以 LIFF SDK 取得的 ID token |
| `bindingKey` | string | 是 | 使用者輸入的公司金鑰 |

### 驗證條件

- `idToken` 的條件同[登入 API：驗證條件][login-validation]。
- `bindingKey` 必須是字串，長度不得超過 256 字元；不檢查固定格式（格式見 [bindingCredentials 資料規則][binding-key-format]）。
- 空字串或只有空白的 `bindingKey` 不視為格式錯誤，依檢查順序回傳 `BINDING_KEY_INVALID`。
- Server 不對 `bindingKey` 執行 `trim`，以明文等值比對；前端送出前必須去除頭尾空白。
- 未定義的欄位一律忽略，不視為錯誤。
- 不符合上述條件時，回傳 400 `INVALID_REQUEST`；不呼叫 LINE 驗證。

## Response

HTTP 200。

```json
{
  "success": true,
  "data": {
    "company": {
      "id": "3a1c2b0e-0000-0000-0000-000000000000",
      "name": "OO科技股份有限公司",
      "displayName": "OO科技",
      "identity": "customer",
      "bindingKey": "k7Qm3XpT9wHdR4zN"
    }
  }
}
```

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `company.id` | string | `companies.id`（UUID） |
| `company.name` | string | `companies.name`（完整名稱，非顯示名稱） |
| `company.displayName` | string | `companies.display_name`（公司顯示名稱）；前端可按需要使用 |
| `company.identity` | string | `internal` 或 `customer`；判斷方式見 [lineAuth 流程：公司解析約定][lineauth-company] |
| `company.bindingKey` | string | `companies.binding_key`，即使用者本次輸入的值 |

- 不回傳角色或其他公司欄位。
- 不回傳是否需要填姓名；由前端依登入結果判斷。
- `identity` 的畫面文字由前端語系處理。

## Error Code

依下表順序檢查，單次請求只回一種錯誤。本 API 的任何結果都不寫 `login_records`。

| 順序 | 情況 | HTTP | `error.code` | `error.message` |
| --- | --- | --- | --- | --- |
| 0 | Request 不符驗證條件 | 400 | `INVALID_REQUEST` | 請求資料格式錯誤 |
| 1 | ID token 驗證失敗 | 401 | `LINE_TOKEN_INVALID` | LINE 登入已失效，請重新登入 |
| 1 | 無法連線 LINE 驗證 API 或逾時 | 500 | `LINE_VERIFY_UNAVAILABLE` | LINE 服務暫時無法使用，請稍後再試 |
| 2 | 帳號已停用 | 403 | `ACCOUNT_DISABLED` | 帳號已停用，請聯絡系統管理員 |
| 3 | 帳號已經綁定 | 403 | `ACCOUNT_ALREADY_BOUND` | 帳號已完成綁定 |
| 4 | 金鑰空白或查無公司 | 400 | `BINDING_KEY_INVALID` | 公司金鑰不正確，請確認後重新輸入 |
| 5 | 公司 `status` 非 `active` | 403 | `COMPANY_NOT_BINDABLE` | 此公司目前無法綁定，請聯絡系統管理員 |
| — | 超過全路由頻率限制 | 429 | `TOO_MANY_REQUESTS` | 請求過於頻繁，請稍後再試 |

`error.message` 為預設訊息；前端依 `error.code` 查[前端語系][web-localization]顯示，呈現方式見[前端路由：查詢失敗的呈現][web-routing-lookup-errors]。

## 行為約定

- 本 API 只讀取資料：不建立或更新 `users`、不發 Token、不設定或清除 cookie、不切換圖文選單。
- 查詢結果不保存。查詢通過不代表綁定一定成功；送出綁定時依[綁定 API][bind-contract] 重新檢查全部條件。
- 不檢查預設角色是否存在；缺少時於送出綁定時拒絕。
- 前端收到 401 `LINE_TOKEN_INVALID` 時，禁止觸發換票，應重新以 LIFF 取得 LINE 身分。
- 本文件新增的錯誤碼必須同步加入前端語系檔（見[前端語系][web-localization]）。

## 關聯文件

- [lineAuth 流程][lineauth-lookup]：查詢步驟與失敗種類。
- [lineAuth 資料規則][lineauth-data-rules]：可查詢對象與公司比對。
- [lineAuth 權限][lineauth-permissions]：可否查詢。
- [綁定 API][bind-contract]：查詢後送出綁定。
- [登入 API][login-contract]：`idToken` 驗證條件與登入結果。
- [共用規範][conventions]：回應外層、HTTP 狀態碼與共用錯誤碼。
- [前端路由：綁定頁][web-routing-bind]：綁定步驟與失敗呈現。
- [前端語系][web-localization]：錯誤訊息對照。

[lineauth-lookup]: ../../modules/lineAuth/flows.md#綁定前查詢公司
[lineauth-company]: ../../modules/lineAuth/flows.md#公司解析約定
[lineauth-data-rules]: ../../modules/lineAuth/data-rules.md
[lineauth-permissions]: ../../modules/lineAuth/permissions.md
[binding-key-format]: ../../modules/bindingCredentials/data-rules.md#binding_key-格式與產生方式
[bind-contract]: ./bind.md
[login-contract]: ./login.md
[login-validation]: ./login.md#驗證條件
[conventions]: ../../project/conventions.md
[web-routing-bind]: ../../../apps/web/docs/routing.md#綁定頁
[web-routing-lookup-errors]: ../../../apps/web/docs/routing.md#查詢失敗的呈現
[web-localization]: ../../../apps/web/docs/localization.md#錯誤訊息
