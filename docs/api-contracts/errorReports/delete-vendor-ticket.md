# 刪除轉原廠工單

> 刪除回報單既有的轉原廠工單。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策同步可見範圍、文字欄位、處理回覆、派工說明、建立操作紀錄與系統管理者測試建單等規則後，同日工程師核准。

## 適用範圍

供 `reports/[id]` 處理檢視轉原廠區塊的「刪除」使用。共用約定見 [API 一覽][readme]。

## Endpoint

`DELETE /api/error-reports/vendor-ticket/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |

不需要 Body。

## Response

成功回 `200`，`data` 同 [get-error-report]，其中 `vendorTicket` 為 `null`。

## 驗證條件

- 該回報單必須已有轉原廠工單。
- 母單為 `completed` 或 `processing`（駁回後）時都可以刪除（見 [data-rules.md]）。

## 權限

- 目前承接者或系統管理者可刪除；其他角色回 `403 FORBIDDEN`（見 [permissions.md]）。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | `id` 格式錯誤 |
| 403 | `FORBIDDEN` | 不是目前承接者或系統管理者 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在 |
| 404 | `VENDOR_TICKET_NOT_FOUND` | 該回報單沒有轉原廠工單 |

## 行為約定

- 硬刪除該工單列。
- 不改寫 `is_tracked`（見 [data-rules.md]），不寫入 `report_logs`，不發送通知。
- 刪除後，母單為 `completed` 時可再次建立工單；母單為 `processing` 時，須等再次結案後才能建立。

## 範例

```http
DELETE /api/error-reports/vendor-ticket/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
```

## 關聯文件

- [API 一覽][readme]：共用約定。
- [data-rules.md]：轉原廠工單規則。

[readme]: ./README.md
[get-error-report]: ./get-error-report.md
[data-rules.md]: ../../modules/errorReports/data-rules.md
[permissions.md]: ../../modules/errorReports/permissions.md
