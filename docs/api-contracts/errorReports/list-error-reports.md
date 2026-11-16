# 查詢回報單列表

> 依篩選條件分頁查詢回報單。客戶與內部人員共用這支 API，由後端依登入者角色決定可用的篩選條件與回傳欄位。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策同步可見範圍、文字欄位、處理回覆、派工說明、建立操作紀錄與系統管理者測試建單等規則後，同日工程師核准。

## 適用範圍

供 `reports/list` 的客戶列表與內部人員列表使用，含分頁籤各狀態數量。內部人員列表上方的統計卡由 [get-error-report-summary] 提供。共用約定見 [API 一覽][readme]。

## Endpoint

`GET /api/error-reports`

## Request

Query 參數皆為選填。

| 欄位 | 型別 | 適用角色 | 說明 |
| --- | --- | --- | --- |
| `page` | 整數字串 | 全部 | 頁碼，依[共用分頁規範][conventions-pagination] |
| `pageSize` | 整數字串 | 全部 | 每頁筆數，依[共用分頁規範][conventions-pagination] |
| `status` | `pending` \| `processing` \| `completed` | 全部 | 狀態；未提供表示全部 |
| `keyword` | string | 全部 | 關鍵字；比對範圍見「行為約定」 |
| `scope` | `mine` \| `company` | 客戶 | `mine` 為自己提出的；`company` 為同公司全部；未提供時為 `mine` |
| `companyId` | string（UUID） | 內部人員 | 公司 |
| `projectId` | string（UUID） | 全部 | 專案 |
| `equipmentType` | `hardware` \| `software` | 全部 | 設備類型 |
| `overdue` | `true` | 內部人員 | 只查逾期未接單 |
| `tracked` | `true` | 內部人員 | 只查繼續追蹤轉原廠的單 |
| `createdFrom` | string（ISO 8601） | 內部人員 | 建立時間下限（含）；前端「近 7 天」傳現在減 7 天 |

## Response

成功回 `200`，`data` 為[共用分頁結果][conventions-pagination]再加上 `statusCounts`：`{ items, total, page, pageSize, statusCounts }`。

`statusCounts` 供分頁籤顯示數量：

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `all` | number | 全部狀態的單數 |
| `pending` | number | `pending` 的單數 |
| `processing` | number | `processing` 的單數 |
| `completed` | number | `completed` 的單數 |

`items` 的欄位如下；「客戶」欄為否的欄位不出現在客戶的回應中。

| 欄位 | 型別 | 客戶 | 說明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 回報單 ID |
| `code` | string | 是 | 單號 |
| `status` | string | 是 | 狀態 |
| `content` | string | 是 | 問題描述；列表標題由前端截斷顯示 |
| `project` | `{ id, name }` | 是 | 專案 |
| `company` | `{ id, name }` | 否 | 公司 |
| `equipment` | `{ id, code, name, type }` | 是 | 設備 |
| `reporter` | `{ id, name }` | 是 | 回報人 |
| `accepter` | `{ id, name }` \| null | 否 | 目前承接者 |
| `isTracked` | boolean | 否 | 是否繼續追蹤轉原廠 |
| `isOverdue` | boolean | 否 | 是否逾期未接單 |
| `isMine` | boolean | 是 | 是否為登入者提出 |
| `isRejected` | boolean | 是 | 是否曾被駁回（`rejectReason` 不為 `null`） |
| `canReject` | boolean | 是 | 登入者現在能否駁回 |
| `rejectDeadline` | string \| null | 是 | 可駁回期限 |
| `createTime` | string | 是 | 建立時間 |
| `completeTime` | string \| null | 是 | 完成時間 |

欄位定義與 [get-error-report] 相同者不再重述。

## 驗證條件

- 列舉、UUID、日期格式不符時回 `400 INVALID_REQUEST`。
- 傳入不適用於登入者角色的參數（例如客戶傳 `companyId`）時回 `400 INVALID_REQUEST`。
- 未知的 Query 參數回 `400 INVALID_REQUEST`。

## 權限

- 只回傳登入者可見範圍內的回報單；可見範圍依 [API 一覽][readme]「資料可見範圍」。
- 沒有回報單查看權限的角色回 `403 FORBIDDEN`。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | Query 參數不合法 |
| 403 | `FORBIDDEN` | 無查看權限 |

## 行為約定

- `keyword` 比對：
  - 內部人員：單號、回報人名稱、設備代碼與名稱、問題描述。
  - 客戶：單號、問題描述。
  - 以部分符合比對，不分大小寫。
- `overdue=true` 等同 `status = pending` 且建立時間早於現在 15 分鐘（依 [flows.md] 逾時未接單）。
- 多個條件同時提供時取交集。
- 排序固定為 `createTime` 由新到舊，相同時再依 `code` 由大到小，確保分頁穩定。
- `total` 與 `items` 採用相同的篩選條件與可見範圍。
- `statusCounts` 套用本次除 `status` 以外的所有條件（含客戶的 `scope`）與可見範圍；切換分頁籤時各數字不變。

## 範例

```http
GET /api/error-reports?status=processing&projectId=c3d1...&page=1&pageSize=10
```

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90",
        "code": "SR-20261029-003",
        "status": "processing",
        "content": "揀貨站排程後，新任務一直沒有自動派發給 AGV……",
        "project": { "id": "c3d1...", "name": "示範專案 A2" },
        "company": { "id": "a9e2...", "name": "示範公司 A" },
        "equipment": { "id": 12, "code": "WCS-01", "name": "任務派發模組", "type": "software" },
        "reporter": { "id": "5f1a...", "name": "黃大偉" },
        "accepter": { "id": "8e4b...", "name": "陳志豪" },
        "isTracked": false,
        "isOverdue": false,
        "isMine": false,
        "isRejected": false,
        "canReject": false,
        "rejectDeadline": null,
        "createTime": "2026-10-29T10:15:00+08:00",
        "completeTime": null
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10,
    "statusCounts": { "all": 5, "pending": 2, "processing": 1, "completed": 2 }
  }
}
```

範例中的 ID 以 `...` 省略，僅為示意。

## 關聯文件

- [API 一覽][readme]：共用約定。
- [get-error-report]：欄位定義。
- [LINE 售服系統共用規範][conventions-pagination]：分頁參數。

[readme]: ./README.md
[get-error-report]: ./get-error-report.md
[get-error-report-summary]: ./get-error-report-summary.md
[flows.md]: ../../modules/errorReports/flows.md
[conventions-pagination]: ../../project/conventions.md#分頁
