# 查詢建單可選設備

> 定義 `GET /api/projects/report-options/:projectId/equipments` 的請求、回應與限制，供回報建單頁（`reports/new`）在選定專案後選擇設備。
>
> **文件狀態：已核准。** 2026-11-11 依工程師決策新增：系統管理員可查 `disabled` 專案、其他角色回 403、路徑置於 `report-options` 下、回傳欄位與排序由 Documenter 提案並經工程師確認；同日工程師明確核准，尚未實作。

## 適用範圍與 Endpoint

`GET /api/projects/report-options/:projectId/equipments`。客戶（`user`）與系統管理員（`admin`）可呼叫，其他角色回 403。專案清單見 [查詢建單可選專案][list-report-project-options]。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| path | projectId | string | 必填 | 合法 UUID，不 trim |

不接受 body。不接受 query；帶任何 query 欄位回 400／`INVALID_REQUEST`。

## 行為約定

1. 通過認證與最新帳號狀態檢查後先檢查角色；非 `user`／`admin` 回 403／`FORBIDDEN`，不查專案。
2. 客戶只能查自己公司（`users.company_id`）底下 `status = active` 的專案；專案不存在、屬於其他公司或為 `disabled` 時，一律回 404／`PROJECT_NOT_FOUND`，不透露專案是否存在。
3. 系統管理員可查任一專案，包含 `disabled` 專案；專案不存在時回 404／`PROJECT_NOT_FOUND`。
4. 回傳該專案的全部設備，只含建單選擇所需欄位；不回傳是否被回報單引用（`referenced`）。
5. 清單只供選擇；實際建單由 [建立回報單][create-error-report] 重新驗證設備是否屬於所選專案。

## Response

HTTP 200；`data` 為 `ReportEquipmentOption[]`，依 `code`、`id` 排序；不分頁，專案沒有設備時為 `[]`。欄位型別見 [共通規則]。

`id` 即建立回報單時送出的 `equipmentId`。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
GET /api/projects/report-options/33333333-3333-4333-8333-333333333333/equipments
```

HTTP 200：

```json
{
  "success": true,
  "data": [
    { "id": 12, "code": "AGV-101", "name": "搬運車", "type": "hardware" },
    { "id": 15, "code": "WMS-01", "name": "倉儲管理系統", "type": "software" }
  ]
}
```

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

| HTTP | code | 情境 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | `projectId` 不是合法 UUID，或帶有 query 欄位 |
| 403 | FORBIDDEN | 角色不是 `user` 或 `admin` |
| 404 | PROJECT_NOT_FOUND | 專案不存在；客戶查詢其他公司或 `disabled` 專案 |

失敗回應示例（HTTP 404）：

```json
{
  "success": false,
  "error": {
    "code": "PROJECT_NOT_FOUND",
    "message": "找不到專案"
  }
}
```

## 關聯文件

- [入口]：端點索引與文件閱讀順序。
- [共通規則]：認證、回應型別、錯誤訊息。
- [查詢建單可選專案][list-report-project-options]：可選專案清單。
- [權限]：建單可選清單的角色與可見範圍。
- [建立回報單][create-error-report]：建單時的專案與設備驗證。

[入口]: ./README.md
[共通規則]: ./common.md
[權限]: ../../modules/projectManagement/permissions.md
[list-report-project-options]: ./list-report-project-options.md
[create-error-report]: ../errorReports/create-error-report.md
