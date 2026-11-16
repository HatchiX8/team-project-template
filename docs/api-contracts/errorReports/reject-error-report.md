# 駁回回報單

> 回報人在結案後 24 小時內，駁回已完成的回報單，讓回報單回到處理中。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策補充系統管理者不可駁回自己建立的測試單，同日工程師核准。

## 適用範圍

供 `reports/list` 客戶列表與 `reports/[id]` 客戶檢視的「駁回」操作使用。共用約定見 [API 一覽][readme]。

## Endpoint

`POST /api/error-reports/reject/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |
| Body | `reason` | string | 是 | 駁回原因；去除前後空白後不可為空字串 |

## Response

成功回 `200`，`data` 同 [get-error-report]。

## 驗證條件

- 回報單 `status` 必須為 `completed`。
- `reject_quota` 必須大於 0。
- 現在時間必須在 `complete_time` 起 24 小時內。

## 權限

- 只有身為客戶的回報人（`user_id` 為登入者）可駁回；同公司其他客戶與內部人員回 `403 FORBIDDEN`（見 [permissions.md]）。
- 系統管理者不可駁回，包含自己建立的測試單（回報人為該系統管理者本人），回 `403 FORBIDDEN`。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | `reason` 缺漏、格式錯誤或為空字串 |
| 400 | `REPORT_STATUS_INVALID` | 回報單不是 `completed` |
| 400 | `REJECT_QUOTA_EXHAUSTED` | 已沒有剩餘駁回次數 |
| 400 | `REJECT_WINDOW_EXPIRED` | 已超過結案後 24 小時 |
| 403 | `FORBIDDEN` | 不是該單回報人，或為系統管理者 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在 |

## 行為約定

1. 以條件式更新將 `status` 由 `completed` 改為 `processing`：`reject_quota` 減 1、`reject_reason` 寫入 `reason`、`complete_time` 清為 `NULL`；`accepter_id` 維持不變。
2. 同一交易新增 `report_logs`（`type = reject`，`user_id` 為登入者）。
3. 既有轉原廠工單保留，不自動改寫 `is_tracked`。
4. 交易成功後以 LINE 通知目前承接者，計入 `message_send_count`（見 [flows.md]）。
5. `issue_reason`、`resolution_result` 保留原值，不清空（見 [flows.md]）。

## 範例

```http
POST /api/error-reports/reject/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
Content-Type: application/json

{ "reason": "調整後尖峰時段仍然會逾時。" }
```

```json
{
  "success": false,
  "error": {
    "code": "REJECT_WINDOW_EXPIRED",
    "message": "已超過可駁回時間"
  }
}
```

錯誤訊息文字僅為示意。

## 關聯文件

- [API 一覽][readme]：共用約定。
- [flows.md]：駁回轉換條件與通知。
- [data-rules.md]：`reject_quota`、`reject_reason`、`complete_time` 規則。

[readme]: ./README.md
[get-error-report]: ./get-error-report.md
[flows.md]: ../../modules/errorReports/flows.md
[data-rules.md]: ../../modules/errorReports/data-rules.md
[permissions.md]: ../../modules/errorReports/permissions.md
