# 查詢回報單詳情

> 取得單一回報單的內容、處理回覆、附件、操作紀錄與轉原廠工單。回傳欄位依登入者角色不同。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策補充無查看權限角色的回應，以及系統管理者的 `canReject`，同日工程師核准。

## 適用範圍

供 `reports/[id]` 的客戶檢視與處理檢視使用；狀態轉換與更新類 API 成功時也回傳本文件定義的 `data`。共用約定見 [API 一覽][readme]。

## Endpoint

`GET /api/error-reports/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |

## Response

成功回 `200`，`data` 為下列物件。「客戶」欄標示客戶是否收到該欄位；客戶收不到的欄位不出現在回應中，而不是回傳 `null`。

| 欄位 | 型別 | 客戶 | 說明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 回報單 ID |
| `code` | string | 是 | 單號，例如 `SR-20261029-003` |
| `status` | `pending` \| `processing` \| `completed` | 是 | 狀態 |
| `content` | string | 是 | 客戶提出的問題描述 |
| `issueReason` | string \| null | 是 | 問題原因 |
| `resolutionResult` | string \| null | 是 | 處理結果 |
| `internalReply` | string \| null | 否 | 內部備註 |
| `project` | `{ id, name }` | 是 | 所屬專案 |
| `company` | `{ id, name }` | 是 | 專案所屬公司 |
| `equipment` | `{ id, code, name, type }` | 是 | 設備；`type` 為 `hardware` \| `software` |
| `reporter` | `{ id, name }` | 是 | 回報人 |
| `accepter` | `{ id, name }` \| null | 否 | 目前承接者；未受理為 `null` |
| `dispatchDesc` | string \| null | 否 | 派工說明；沒有時為 `null` |
| `projectManager` | `{ id, name }` | 否 | 專案負責人 |
| `dispatchers` | `{ id, name }[]` | 否 | 專案接單人；可能有多人或沒有 |
| `isTracked` | boolean | 否 | 是否繼續追蹤轉原廠 |
| `isOverdue` | boolean | 否 | `pending` 且建立超過 15 分鐘（依 [flows.md] 逾時未接單） |
| `rejectQuota` | number | 是 | 剩餘駁回次數 |
| `rejectReason` | string \| null | 是 | 駁回原因 |
| `rejectDeadline` | string \| null | 是 | 可駁回期限（`completeTime` 加 24 小時）；未完成為 `null` |
| `canReject` | boolean | 是 | 登入者現在能否駁回；條件見 [reject-error-report]。系統管理者一律為 `false`，包含自己建立的測試單 |
| `createTime` | string | 是 | 建立時間 |
| `completeTime` | string \| null | 是 | 完成時間 |
| `attachments` | `Attachment[]` | 是 | 附件，依上傳順序 |
| `logs` | `ReportLog[]` | 是 | 操作紀錄，依時間由舊到新 |
| `vendorTicket` | `VendorTicket` \| null | 否 | 轉原廠工單；沒有時為 `null` |

`Attachment`：

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | number | 附件 ID，供 [download-report-attachment] 使用 |
| `originalName` | string | 原始檔名 |
| `mimeType` | string | MIME 類型 |
| `sizeBytes` | number | 檔案大小（位元組） |
| `createTime` | string | 上傳時間 |

`ReportLog`：

| 欄位 | 型別 | 客戶 | 說明 |
| --- | --- | --- | --- |
| `type` | `create` \| `accept` \| `dispatch` \| `complete` \| `reject` | 是 | 操作類型，見 [`report_logs` schema][report_logs-schema] |
| `user` | `{ id, name }` | 否 | `report_logs.user_id` 對應的使用者；`create` 為回報人，`dispatch` 為被指派者，其餘為執行者 |
| `createTime` | string | 是 | 發生時間 |

`VendorTicket`：

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `content` | string | 工單內容 |
| `completeTime` | string \| null | 工單完成時間 |
| `createTime` | string | 建立時間 |
| `updateTime` | string \| null | 最後更新時間 |

## 驗證條件

- `id` 必須是 UUID 格式。

## 權限

- 可查看的角色見 [permissions.md]「查看回報單」；可見範圍依 [API 一覽][readme]「資料可見範圍」。
- 沒有回報單查看權限的角色（目前為 `analyst`）回 `403 FORBIDDEN`；回報單不在登入者可見範圍內時回 `404 REPORT_NOT_FOUND`。檢查順序見 [API 一覽][readme]「資料可見範圍」。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | `id` 格式錯誤 |
| 403 | `FORBIDDEN` | 無查看權限 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在或不在可見範圍內 |

## 行為約定

- 唯讀，不改變任何資料。
- 不提供「站點」「功能」資訊；建單只選設備，設備資訊以 `equipment` 為準。
- 附件只回傳中繼資料，不回傳存放路徑；檔案內容透過 [download-report-attachment] 取得。

## 範例

```http
GET /api/error-reports/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
```

```json
{
  "success": true,
  "data": {
    "id": "7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90",
    "code": "SR-20261029-003",
    "status": "processing",
    "content": "揀貨站排程後，新任務一直沒有自動派發給 AGV，需要手動重新整理才會出現。",
    "issueReason": null,
    "resolutionResult": null,
    "internalReply": "已連到現場主機，確認派發服務的日誌有逾時紀錄。",
    "project": { "id": "c3d1...", "name": "示範專案 A2" },
    "company": { "id": "a9e2...", "name": "示範公司 A" },
    "equipment": { "id": 12, "code": "WCS-01", "name": "任務派發模組", "type": "software" },
    "reporter": { "id": "5f1a...", "name": "黃大偉" },
    "accepter": { "id": "8e4b...", "name": "陳志豪" },
    "dispatchDesc": null,
    "projectManager": { "id": "2c7d...", "name": "楊佳穎" },
    "dispatchers": [{ "id": "9a3f...", "name": "張淑貞" }],
    "isTracked": false,
    "isOverdue": false,
    "rejectQuota": 1,
    "rejectReason": null,
    "rejectDeadline": null,
    "canReject": false,
    "createTime": "2026-10-29T10:15:00+08:00",
    "completeTime": null,
    "attachments": [
      { "id": 31, "originalName": "錯誤畫面.png", "mimeType": "image/png", "sizeBytes": 248112, "createTime": "2026-10-29T10:15:00+08:00" }
    ],
    "logs": [
      { "type": "create", "user": { "id": "5f1a...", "name": "黃大偉" }, "createTime": "2026-10-29T10:15:00+08:00" },
      { "type": "accept", "user": { "id": "9a3f...", "name": "張淑貞" }, "createTime": "2026-10-29T10:40:00+08:00" },
      { "type": "dispatch", "user": { "id": "9a3f...", "name": "張淑貞" }, "createTime": "2026-10-29T10:45:00+08:00" }
    ],
    "vendorTicket": null
  }
}
```

範例中的 ID 以 `...` 省略，僅為示意。

## 關聯文件

- [API 一覽][readme]：共用約定。
- [permissions.md]：查看權限。
- [`project_reports` schema][project_reports-schema]、[`report_logs` schema][report_logs-schema]：欄位來源。

[readme]: ./README.md
[reject-error-report]: ./reject-error-report.md
[download-report-attachment]: ./download-report-attachment.md
[flows.md]: ../../modules/errorReports/flows.md
[permissions.md]: ../../modules/errorReports/permissions.md
[project_reports-schema]: ../../schemas/project_reports.md
[report_logs-schema]: ../../schemas/report_logs.md
