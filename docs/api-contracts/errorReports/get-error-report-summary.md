# 查詢回報單統計

> 提供內部人員列表頁上方統計卡的數字。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策同步可見範圍、文字欄位、處理回覆、派工說明、建立操作紀錄與系統管理者測試建單等規則後，同日工程師核准。

## 適用範圍

供 `reports/list` 內部人員列表的統計卡使用。分頁籤各狀態數量由 [list-error-reports] 的 `statusCounts` 提供，不在本 API。共用約定見 [API 一覽][readme]。

## Endpoint

`GET /api/error-reports/summary`

## Request

不接受任何 Query 參數；統計卡不受列表篩選條件影響。

## Response

成功回 `200`，`data` 如下：

| 欄位 | 型別 | 畫面卡片 | 計算方式 |
| --- | --- | --- | --- |
| `pending` | number | 待受理 | `status = pending` 的單數 |
| `processing` | number | 處理中 | `status = processing` 的單數，含駁回後回到處理中的單 |
| `rejected` | number | 客戶駁回 | `status = processing` 且 `reject_reason` 不為 `NULL` 的單數，即被駁回、尚未重新結案的單 |
| `overdue` | number | 逾期未接 | `status = pending` 且 `create_time` 早於現在 15 分鐘的單數 |
| `completedToday` | number | 今日完成 | `complete_time` 落在今天（`Asia/Taipei`，00:00 至隔日 00:00）的單數 |

- 以上都是單據數，不是 `report_logs` 的事件次數。
- 被駁回的單會清空 `complete_time`，因此不計入 `completedToday`。

## 驗證條件

- 帶任何 Query 參數時回 `400 INVALID_REQUEST`。

## 權限

- 只有內部人員可查詢；客戶與沒有回報單查看權限的角色回 `403 FORBIDDEN`。
- 只統計登入者可見範圍內的回報單；可見範圍依 [API 一覽][readme]「資料可見範圍」。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 帶了 Query 參數 |
| 403 | `FORBIDDEN` | 客戶或無查看權限 |

## 行為約定

- 唯讀，不改變任何資料。
- 第一版不提供與前一日比較的增減值；前端卡片的「較昨日」提示不顯示。
- 實作時 `/summary` 路由必須註冊在 `/:id` 之前，避免 `summary` 被當成回報單 ID。

## 範例

```http
GET /api/error-reports/summary
```

```json
{
  "success": true,
  "data": {
    "pending": 12,
    "processing": 34,
    "rejected": 3,
    "overdue": 2,
    "completedToday": 18
  }
}
```

## 關聯文件

- [API 一覽][readme]：共用約定。
- [list-error-reports]：列表與分頁籤數量。
- [flows.md]：逾時未接單的 15 分鐘規則。

[readme]: ./README.md
[list-error-reports]: ./list-error-reports.md
[flows.md]: ../../modules/errorReports/flows.md
