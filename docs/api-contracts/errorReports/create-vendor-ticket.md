# 建立轉原廠工單

> 為已完成的回報單建立轉原廠工單；每張回報單最多一筆。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策將工單內容納入去除前後空白規則，同日工程師核准。

## 適用範圍

供 `reports/[id]` 處理檢視轉原廠區塊的「建立」使用。共用約定見 [API 一覽][readme]。

## Endpoint

`POST /api/error-reports/vendor-ticket/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |
| Body | `content` | string | 是 | 工單內容；去除前後空白後不可為空字串，並儲存去除後的值（見 [API 一覽][readme]「文字欄位」） |
| Body | `completeTime` | string（ISO 8601）\| null | 否 | 工單完成時間；未提供視為 `null` |

## Response

成功回 `201`，`data` 同 [get-error-report]。

## 驗證條件

- 回報單 `status` 必須為 `completed`；不檢查 `is_tracked`。
- 該回報單不可已有轉原廠工單。

## 權限

- 目前承接者或系統管理者可建立；其他角色回 `403 FORBIDDEN`（見 [permissions.md]）。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 欄位缺漏、格式錯誤或 `content` 為空字串 |
| 400 | `REPORT_STATUS_INVALID` | 回報單不是 `completed`，包含駁回後的 `processing` |
| 400 | `VENDOR_TICKET_EXISTS` | 該回報單已有轉原廠工單 |
| 403 | `FORBIDDEN` | 不是目前承接者或系統管理者 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在 |

## 行為約定

- 建立工單不自動改寫 `is_tracked`（見 [data-rules.md]）。
- 不寫入 `report_logs`，不發送通知。
- 兩個請求同時建立時，以 `vendor_tickets.report_id` 唯一約束擋下後到者，回 `VENDOR_TICKET_EXISTS`。

## 範例

```http
POST /api/error-reports/vendor-ticket/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
Content-Type: application/json

{ "content": "請原廠協助確認派發服務逾時的根本原因，並提供修正版本。", "completeTime": null }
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
