# accessRecords API Contract

> 系統管理員查詢登入紀錄與 API 超限紀錄的 API 一覽與共用約定。各 API 的細節見個別文件。
>
> **文件狀態：已核准。** 2026-11-06 依工程師逐題決策新增，2026-11-09 工程師核准；未實作或串接。

## 適用範圍

適用於 `login_records` 與 `api_request_records` 的查詢。業務規則以 [accessRecords 資料規則][data-rules]、[流程][flows]與[權限][permissions]為準。

不提供手動新增、修改、刪除或匯出紀錄的 API，也不提供單筆詳情 API。紀錄寫入與 API 限流由系統自動處理，沒有對外端點。

## API 一覽

| Method | Path | 用途 | 角色 | 契約 |
| --- | --- | --- | --- | --- |
| GET | `/api/access-records/login-records` | 查詢登入紀錄 | admin | [list-login-records.md] |
| GET | `/api/access-records/api-request-records` | 查詢 API 超限紀錄 | admin | [list-api-request-records.md] |

## 認證與權限

- 兩支 API 都使用 `Authorization: Bearer <accessJWT>`，由 lineAuth middleware 驗證 access 並查資料庫取得最新角色。
- 只有 `admin` 可以查詢，資料範圍為全部公司，`ip` 與 `user_agent` 不遮罩。
- 其他角色一律回 403，包含查詢本人的紀錄。

## 共用查詢參數

| 欄位 | 型別 | 預設 | 驗證 |
| --- | --- | --- | --- |
| `startTime` | string（ISO 8601） | 查詢當下往前 7 天 | 必須含時區，例如 `+08:00` 或 `Z`；須與 `endTime` 成對提供 |
| `endTime` | string（ISO 8601） | 查詢當下 | 同上；`startTime` 必須早於 `endTime` |
| `userId` | string（UUID） | 不篩選 | 合法 UUID；精確比對 |
| `ip` | string | 不篩選 | 1～45 字元；精確比對；不驗證 IP 格式，才查得到後備值 `unknown` |
| `page` | 整數字串 | `1` | 依[共用分頁規範][conventions-pagination] |
| `pageSize` | 整數字串 | `10` | 依[共用分頁規範][conventions-pagination]；大於 100 時以 100 計 |

- 時間區間包含 `startTime`、不包含 `endTime`。
- 時間值的 `+` 在網址中必須編碼為 `%2B`，否則會被解析成空格而回 400。
- 同時提供多個條件時，紀錄必須全部符合。

## 共用請求驗證

下列情況回 `400 INVALID_REQUEST`：

- 出現該 API 未列出的 query，包含對方專用的參數（例如在超限紀錄傳 `status`）。
- 同一參數重複出現，或參數值為空字串。
- 時間格式錯誤、未含時區、起訖只提供一個，或 `startTime` 不早於 `endTime`。
- 帶 request body。

文字參數不自動 trim。

## 共用回應規則

- 成功回 HTTP 200，`data` 依[共用分頁結果][conventions-pagination]回傳 `items`、`total`、`page`、`pageSize`。
- 查無資料時回 `items: []`，不視為錯誤。
- `id` 來自資料庫 `BIGINT`，一律以字串回傳，避免超過 JavaScript 安全整數範圍時失真。
- 日期時間使用含時區的 ISO 8601。
- 「完整欄位」指該表全部業務欄位，不含 `create_id`、`create_time`、`update_id`、`update_time`。
- 不回傳使用者姓名；`userId` 不代表該使用者仍存在。

## 共用 Error Code

| HTTP | `error.code` | `error.message` | 情境 |
| --- | --- | --- | --- |
| 400 | `INVALID_REQUEST` | 請求資料格式錯誤 | 見共用請求驗證 |
| 401 | `UNAUTHORIZED` | 請先登入或重新登入 | access 無效或過期 |
| 403 | 依[帳號狀態拒絕][protected-rejection] | 依[帳號狀態拒絕][protected-rejection] | access 有效，但帳號不可登 |
| 403 | `FORBIDDEN` | 您沒有執行此操作的權限 | 非 admin |
| 429 | `TOO_MANY_REQUESTS` | 請求過於頻繁，請稍後再試 | 超過全路由頻率限制 |
| 500 | `INTERNAL_SERVER_ERROR` | 依[全域錯誤處理][server-error-handling] | 查詢失敗 |

檢查順序為認證、帳號狀態、角色、請求驗證。非 admin 不論參數是否正確都回 403。

## 關聯文件

- [accessRecords 資料規則][data-rules]：篩選、排序與資料語意。
- [accessRecords 流程][flows]：查詢步驟。
- [accessRecords 權限][permissions]：查詢角色與資料範圍。
- [共用規範][conventions]：回應外層、日期時間與分頁。
- [登入 API：帳號狀態拒絕][protected-rejection]：受保護 API 的 403 錯誤碼。

[list-login-records.md]: ./list-login-records.md
[list-api-request-records.md]: ./list-api-request-records.md
[data-rules]: ../../modules/accessRecords/data-rules.md
[flows]: ../../modules/accessRecords/flows.md
[permissions]: ../../modules/accessRecords/permissions.md
[conventions]: ../../project/conventions.md
[conventions-pagination]: ../../project/conventions.md#分頁
[protected-rejection]: ../lineAuth/login.md#受保護-api-的帳號狀態拒絕
[server-error-handling]: ../../../apps/server/src/shared/README.md
