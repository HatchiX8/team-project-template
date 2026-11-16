# 查詢派工候選人

> 列出可以接手指定回報單的人員，也就是該單所屬專案的處理與備用人員。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策同步可見範圍、文字欄位、處理回覆、派工說明、建立操作紀錄與系統管理者測試建單等規則後，同日工程師核准。

## 適用範圍

供 `reports/[id]` 處理檢視的指派對話框列出可選人員；選定後以 [dispatch-error-report] 送出。共用約定見 [API 一覽][readme]。

projectManagement 的「可指派人員查詢」用於挑選要加入專案的成員，不看專案，不適用於派工。

## Endpoint

`GET /api/error-reports/assignees/:id`

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | string（UUID） | 是 | 回報單 ID |

## Response

成功回 `200`，`data` 為下列物件的陣列；沒有可選人員時為空陣列。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | string | 使用者 ID，作為 [dispatch-error-report] 的 `accepterId` |
| `name` | string | 使用者名稱 |
| `memberType` | `handler` \| `backup` | 在該專案的成員類型 |

## 驗證條件

- 回報單 `status` 必須為 `processing`，與派工條件一致。

## 權限

- 該專案接單人或系統管理者可查詢，與派工權限一致；其他角色回 `403 FORBIDDEN`（見 [permissions.md]）。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | `id` 格式錯誤 |
| 400 | `REPORT_STATUS_INVALID` | 回報單不是 `processing` |
| 403 | `FORBIDDEN` | 不是該專案接單人或系統管理者 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在 |

## 行為約定

- 只列該回報單所屬專案中，`project_members.type` 為 `handler` 或 `backup` 的成員。
- 排除目前承接者。
- 只列有效使用者（`users.status = active`）。
- 排序依 `memberType`（`handler` 在前），再依 `name`。
- 不分頁。
- 唯讀，不改變任何資料。

## 範例

```http
GET /api/error-reports/assignees/7b0c2f4e-1a5d-4c8e-9f3a-2d6b8e1c4a90
```

```json
{
  "success": true,
  "data": [
    { "id": "3d9c...", "name": "李建宏", "memberType": "handler" },
    { "id": "6f2a...", "name": "王淑芬", "memberType": "backup" }
  ]
}
```

範例中的 ID 以 `...` 省略，僅為示意。

## 關聯文件

- [API 一覽][readme]：共用約定。
- [dispatch-error-report]：送出派工。
- [permissions.md]：派工權限與目標資格。

[readme]: ./README.md
[dispatch-error-report]: ./dispatch-error-report.md
[permissions.md]: ../../modules/errorReports/permissions.md
