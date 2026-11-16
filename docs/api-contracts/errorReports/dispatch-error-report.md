# 派工或改派回報單

> 將處理中的回報單指派給同專案的處理或備用人員，變更目前承接者。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策補充被指派者必須為有效使用者，同日工程師核准。

## 適用範圍

供 `reports/[id]` 處理檢視的指派對話框使用。可選人員由 [list-report-assignees] 提供。共用約定見 [API 一覽][readme]。

## Endpoint

`POST /api/error-reports/dispatch/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |
| Body | `accepterId` | string（UUID） | 是 | 被指派者的使用者 ID |
| Body | `dispatchDesc` | string \| null | 否 | 派工說明，寫入 `project_reports.dispatch_desc` |

`dispatchDesc` 的寫入方式（見 [data-rules.md]）：

- 提供字串時先去除前後空白；去除後為空字串時存為 `NULL`，不回錯誤。
- 傳 `null` 時清空為 `NULL`。
- 未提供時保留上一次的派工說明。

## Response

成功回 `200`，`data` 同 [get-error-report]。

## 驗證條件

- 回報單 `status` 必須為 `processing`。
- `accepterId` 必須是該專案 `project_members.type` 為 `handler` 或 `backup` 的成員。
- `accepterId` 必須是有效使用者（`users.status = active`），與 [list-report-assignees] 列出的範圍一致；目前承接者須為有效使用者見 [flows.md]「跨模組互動」。
- `accepterId` 不可與目前承接者相同。

## 權限

- 該專案接單人或系統管理者可派工與改派；其他角色回 `403 FORBIDDEN`（見 [permissions.md]）。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 欄位缺漏或格式錯誤 |
| 400 | `REPORT_STATUS_INVALID` | 回報單不是 `processing` |
| 400 | `ASSIGNEE_NOT_ELIGIBLE` | 被指派者不是該專案處理或備用人員、帳號已停用，或與目前承接者相同 |
| 403 | `FORBIDDEN` | 不是該專案接單人或系統管理者 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在 |

## 行為約定

1. 更新 `accepter_id` 為 `accepterId`，並依上方規則寫入派工說明 `dispatch_desc`；`status` 不變。被指派者直接承接，不需再確認。
2. 同一交易新增 `report_logs`（`type = dispatch`，`user_id` 為被指派者 `accepterId`；執行派工的登入者記錄於 `create_id`）。
3. 以 Web 小鈴鐺通知被指派者，待通知模組串接；不發 LINE，不計入 `message_send_count`（見 [flows.md]）。

## 範例

```http
POST /api/error-reports/dispatch/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
Content-Type: application/json

{ "accepterId": "8e4b..." }
```

範例中的 ID 以 `...` 省略，僅為示意。

## 關聯文件

- [API 一覽][readme]：共用約定。
- [flows.md]：派工流程與通知。
- [permissions.md]：派工權限與目標資格。

[readme]: ./README.md
[data-rules.md]: ../../modules/errorReports/data-rules.md
[list-report-assignees]: ./list-report-assignees.md
[get-error-report]: ./get-error-report.md
[flows.md]: ../../modules/errorReports/flows.md
[permissions.md]: ../../modules/errorReports/permissions.md
