# 更新回報單欄位

> 更新回報單的處理回覆（問題原因、處理結果）、內部備註與是否繼續追蹤轉原廠；Body 欄位全部選填，只更新有提供的欄位，不改變回報單狀態。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策將原「儲存處理回覆」（`PATCH /api/error-reports/reply/:id`）、「更新內部備註」（`PUT /api/error-reports/internal-reply/:id`）與「設定是否繼續追蹤轉原廠」（`PUT /api/error-reports/tracking/:id`）整併為本 API，同日工程師核准。

## 適用範圍

供 `reports/[id]` 處理檢視使用，包含處理回覆區的「儲存」、「內部備註」儲存與轉原廠區塊的追蹤開關。結案時一併送出處理回覆請用 [complete-error-report]。共用約定見 [API 一覽][readme]。

## Endpoint

`PATCH /api/error-reports/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |
| Body | `issueReason` | string \| null | 否 | 問題原因；`null` 表示清空 |
| Body | `resolutionResult` | string \| null | 否 | 處理結果；`null` 表示清空 |
| Body | `internalReply` | string \| null | 否 | 內部備註；`null` 表示清空 |
| Body | `isTracked` | boolean | 否 | 是否繼續追蹤轉原廠 |

Body 至少要提供一個欄位；未提供的欄位維持原值。

## Response

成功回 `200`，`data` 同 [get-error-report]。

## 驗證條件

- 文字欄位（`issueReason`、`resolutionResult`、`internalReply`）提供字串時，去除前後空白後不可為空字串，並儲存去除後的值（見 [API 一覽][readme]「文字欄位」）；要清空請傳 `null`。
- `isTracked` 必須是 boolean，不接受 `null`。
- 各欄位可更新的回報單狀態如下：

| 欄位 | 回報單 `status` 必須為 | 依據 |
| --- | --- | --- |
| `issueReason`、`resolutionResult` | `processing` | [data-rules.md] 處理回覆 |
| `internalReply` | 不限 | [data-rules.md] `internal_reply` |
| `isTracked` | `completed` | [data-rules.md] `is_tracked` |

- 同一請求提供多個欄位時，每個欄位都必須符合上表的狀態條件；任一欄位不符合時，整個請求回 `400 REPORT_STATUS_INVALID`，不寫入任何欄位。
- 不檢查是否已有轉原廠工單；`is_tracked` 與工單是否存在無關（見 [data-rules.md]）。

## 權限

- 目前承接者或系統管理者可更新（見 [permissions.md]「更新回報單」、「寫入／更新 `internal_reply`」與「設定／變更 `is_tracked`」）；其他角色回 `403 FORBIDDEN`。
- 未受理（`accepter_id` 為 `NULL`）時只有系統管理者符合權限。
- 檢查順序依 [API 一覽][readme]「資料可見範圍」：可見範圍與權限檢查在狀態條件之前。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 沒有提供任何欄位、欄位格式錯誤或文字欄位為空字串 |
| 400 | `REPORT_STATUS_INVALID` | 任一提供的欄位不符合可更新的回報單狀態 |
| 403 | `FORBIDDEN` | 不是目前承接者或系統管理者 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在 |

## 行為約定

- 只更新提供的欄位與基礎稽核欄位，不寫入 `report_logs`，不發送通知。
- 所有提供的欄位在同一次更新中寫入：全部成功，或全部不寫入。
- 狀態條件以條件式更新檢查；同時有其他操作改變狀態，使條件不再成立時，回 `REPORT_STATUS_INVALID`。
- 不改變 `status`、`accepter_id`；狀態轉換與派工使用各自的 API（見 [API 一覽][readme]「狀態轉換 API 的寫入方式」）。
- 不提供內部備註的最後編輯者與時間；畫面不顯示此資訊（工程師決策）。

## 範例

儲存處理回覆（回報單為 `processing`）：

```http
PATCH /api/error-reports/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
Content-Type: application/json

{ "issueReason": "派發服務與排程服務的連線逾時設定不一致，尖峰時段新任務被丟棄。" }
```

更新內部備註：

```http
PATCH /api/error-reports/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
Content-Type: application/json

{ "internalReply": "已連到現場主機，確認派發服務的日誌有逾時紀錄。" }
```

設定繼續追蹤轉原廠（回報單為 `completed`）：

```http
PATCH /api/error-reports/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
Content-Type: application/json

{ "isTracked": true }
```

回報單為 `processing` 時同時送出 `internalReply` 與 `isTracked`，因 `isTracked` 只能在 `completed` 更新，整個請求被拒絕，`internalReply` 也不寫入：

```json
{
  "success": false,
  "error": {
    "code": "REPORT_STATUS_INVALID",
    "message": "回報單目前狀態不允許此操作"
  }
}
```

錯誤訊息文字僅為示意。

## 關聯文件

- [API 一覽][readme]：共用約定、文字欄位與資料可見範圍。
- [get-error-report]：成功回應的 `data` 格式。
- [complete-error-report]：結案時一併寫入處理回覆。
- [data-rules.md]：處理回覆、`internal_reply` 與 `is_tracked` 規則。
- [permissions.md]：更新權限。
- [`project_reports` schema][project_reports-schema]：`issue_reason`、`resolution_result`、`internal_reply`、`is_tracked` 欄位。

[readme]: ./README.md
[get-error-report]: ./get-error-report.md
[complete-error-report]: ./complete-error-report.md
[data-rules.md]: ../../modules/errorReports/data-rules.md
[permissions.md]: ../../modules/errorReports/permissions.md
[project_reports-schema]: ../../schemas/project_reports.md
