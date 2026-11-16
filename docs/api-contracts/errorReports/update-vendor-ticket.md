# 修改轉原廠工單

> 修改回報單既有轉原廠工單的內容或完成時間。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策將工單內容納入去除前後空白規則，同日工程師核准。

## 適用範圍

供 `reports/[id]` 處理檢視轉原廠區塊的「編輯」使用。共用約定見 [API 一覽][readme]。

## Endpoint

`PATCH /api/error-reports/vendor-ticket/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |
| Body | `content` | string | 否 | 工單內容；去除前後空白後不可為空字串，並儲存去除後的值（見 [API 一覽][readme]「文字欄位」） |
| Body | `completeTime` | string（ISO 8601）\| null | 否 | 工單完成時間；`null` 表示清空 |

Body 至少要提供一個欄位；未提供的欄位維持原值。

## Response

成功回 `200`，`data` 同 [get-error-report]。

## 驗證條件

- 該回報單必須已有轉原廠工單。
- 母單為 `completed` 或 `processing`（駁回後）時都可以修改（見 [data-rules.md]）。

## 權限

- 目前承接者或系統管理者可修改；其他角色回 `403 FORBIDDEN`（見 [permissions.md]）。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 沒有提供任何欄位、格式錯誤或 `content` 為空字串 |
| 403 | `FORBIDDEN` | 不是目前承接者或系統管理者 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在 |
| 404 | `VENDOR_TICKET_NOT_FOUND` | 該回報單沒有轉原廠工單 |

## 行為約定

- `completeTime` 由使用者手動填寫或清空，與母單狀態無自動連動（見 [data-rules.md]）。
- 不改寫 `is_tracked`，不寫入 `report_logs`，不發送通知。

## 範例

```http
PATCH /api/error-reports/vendor-ticket/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
Content-Type: application/json

{ "completeTime": "2026-11-03T16:00:00+08:00" }
```

## 關聯文件

- [API 一覽][readme]：共用約定。
- [data-rules.md]：轉原廠工單規則。
- [`vendor_tickets` schema][vendor_tickets-schema]：工單欄位。

[readme]: ./README.md
[get-error-report]: ./get-error-report.md
[data-rules.md]: ../../modules/errorReports/data-rules.md
[permissions.md]: ../../modules/errorReports/permissions.md
[vendor_tickets-schema]: ../../schemas/vendor_tickets.md
