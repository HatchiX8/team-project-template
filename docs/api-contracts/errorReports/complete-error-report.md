# 結案回報單

> 將處理中的回報單設為已完成，並同時寫入處理回覆。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策同步可見範圍、文字欄位、處理回覆、派工說明、建立操作紀錄與系統管理者測試建單等規則後，同日工程師核准。

## 適用範圍

供 `reports/[id]` 處理檢視的「結案」按鈕使用。共用約定見 [API 一覽][readme]。

## Endpoint

`POST /api/error-reports/complete/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |
| Body | `issueReason` | string | 是 | 問題原因 |
| Body | `resolutionResult` | string | 是 | 處理結果 |

兩欄都必填，去除前後空白後不可為空字串（見 [API 一覽][readme]「文字欄位」），並與結案在同一交易寫入。

## Response

成功回 `200`，`data` 同 [get-error-report]。

## 驗證條件

- 回報單 `status` 必須為 `processing`。

## 權限

- 目前承接者或系統管理者可結案；其他角色回 `403 FORBIDDEN`（見 [permissions.md]）。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 欄位缺漏、格式錯誤或為空字串 |
| 400 | `REPORT_STATUS_INVALID` | 回報單不是 `processing` |
| 403 | `FORBIDDEN` | 不是目前承接者或系統管理者 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在 |

## 行為約定

1. 以條件式更新將 `status` 由 `processing` 改為 `completed`，`complete_time` 寫入當下時間，並一併寫入處理回覆。
2. 同一交易新增 `report_logs`（`type = complete`，`user_id` 為登入者）。
3. 交易成功後以 LINE 通知回報人並附駁回入口，計入 `message_send_count`（見 [flows.md]）。
4. 不自動改寫 `is_tracked`，也不建立轉原廠工單。

## 範例

```http
POST /api/error-reports/complete/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
Content-Type: application/json

{
  "issueReason": "派發服務與排程服務的連線逾時設定不一致，尖峰時段新任務被丟棄。",
  "resolutionResult": "已統一逾時設定並重啟派發服務，實測 30 筆任務皆自動派發，此單結案。"
}
```

## 關聯文件

- [API 一覽][readme]：共用約定。
- [flows.md]：結案流程與通知。
- [permissions.md]：結案權限。

[readme]: ./README.md
[get-error-report]: ./get-error-report.md
[flows.md]: ../../modules/errorReports/flows.md
[permissions.md]: ../../modules/errorReports/permissions.md
