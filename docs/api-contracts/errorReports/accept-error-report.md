# 受理回報單

> 專案接單人受理尚未接單的回報單，成為目前承接者，狀態改為處理中。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策同步可見範圍、文字欄位、處理回覆、派工說明、建立操作紀錄與系統管理者測試建單等規則後，同日工程師核准。

## 適用範圍

供 `reports/[id]` 處理檢視的「受理」按鈕使用。共用約定見 [API 一覽][readme]。

## Endpoint

`POST /api/error-reports/accept/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |

不需要 Body。

## Response

成功回 `200`，`data` 同 [get-error-report]。

## 驗證條件

- 回報單 `status` 必須為 `pending`。

## 權限

- 只有該專案的接單人（`project_members.type = dispatcher`）可受理。
- 處理、備用人員與系統管理者不可受理，除非本身也是該專案接單人（見 [permissions.md]）。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | `id` 格式錯誤 |
| 400 | `REPORT_STATUS_INVALID` | 回報單不是 `pending`，包含已被其他接單人先受理 |
| 403 | `FORBIDDEN` | 不是該專案接單人 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在 |

## 行為約定

1. 以條件式更新將 `status` 由 `pending` 改為 `processing`，並寫入 `accepter_id` 為登入者。
2. 同一交易新增 `report_logs`（`type = accept`，`user_id` 為登入者）。
3. 交易成功後以 LINE 通知回報人，並計入 `message_send_count`（見 [flows.md]）。

## 範例

```http
POST /api/error-reports/accept/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
```

```json
{
  "success": false,
  "error": {
    "code": "REPORT_STATUS_INVALID",
    "message": "此回報單已被受理"
  }
}
```

錯誤訊息文字僅為示意。

## 關聯文件

- [API 一覽][readme]：共用約定與狀態轉換寫入方式。
- [flows.md]：受理流程與通知。
- [permissions.md]：受理權限。

[readme]: ./README.md
[get-error-report]: ./get-error-report.md
[flows.md]: ../../modules/errorReports/flows.md
[permissions.md]: ../../modules/errorReports/permissions.md
