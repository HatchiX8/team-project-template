# 查詢建單可選專案

> 定義 `GET /api/projects/report-options` 的請求、回應與限制，供回報建單頁（`reports/new`）選擇專案。
>
> **文件狀態：已核准。** 2026-11-11 依工程師決策新增：系統管理員清單包含 `disabled` 專案、其他角色回 403、路徑置於 `report-options` 下、回傳欄位與排序由 Documenter 提案並經工程師確認；同日工程師明確核准，尚未實作。

## 適用範圍與 Endpoint

`GET /api/projects/report-options`。客戶（`user`）與系統管理員（`admin`）可呼叫，其他角色回 403。設備清單另見 [查詢建單可選設備][list-report-equipment-options]。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

無 path、query、body 參數。

不接受 body。不接受 query；帶任何 query 欄位回 400／`INVALID_REQUEST`。

## 行為約定

1. 通過認證與最新帳號狀態檢查後先檢查角色；非 `user`／`admin` 回 403／`FORBIDDEN`，不查專案。
2. 客戶只列自己公司（`users.company_id`）底下 `status = active` 的專案（見 [權限]「查看建單可選專案與設備」）。
3. 系統管理員沿用全系統查看，列出所有客戶公司的專案，**包含 `disabled` 專案**；回應帶 `status` 供畫面辨識。
4. 只回傳建單選擇所需欄位，不回傳成員、負責人或其他專案資料。
5. 清單只供選擇，不代表可建單；實際建單由 [建立回報單][create-error-report] 重新驗證，選到 `disabled` 專案時由該 API 回 `PROJECT_NOT_AVAILABLE`。

## Response

HTTP 200；`data` 為 `ReportProjectOption[]`，依 `code`、`id` 排序；不分頁，無資料為 `[]`。欄位型別見 [共通規則]。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
GET /api/projects/report-options
```

HTTP 200（系統管理員）：

```json
{
  "success": true,
  "data": [
    {
      "id": "33333333-3333-4333-8333-333333333333",
      "code": "ACME-001",
      "name": "揀貨站自動化",
      "companyName": "示範公司",
      "status": "active"
    },
    {
      "id": "44444444-4444-4444-8444-444444444444",
      "code": "ACME-002",
      "name": "倉儲 AGV 二期",
      "companyName": "示範公司",
      "status": "disabled"
    }
  ]
}
```

客戶呼叫時只會拿到自己公司 `status = active` 的專案。

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

| HTTP | code | 情境 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | 帶有 query 欄位 |
| 403 | FORBIDDEN | 角色不是 `user` 或 `admin` |

本端點無額外專用業務錯誤碼。

失敗回應示例（HTTP 403）：

```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "您沒有執行此操作的權限"
  }
}
```

## 關聯文件

- [入口]：端點索引與文件閱讀順序。
- [共通規則]：認證、回應型別、錯誤訊息。
- [查詢建單可選設備][list-report-equipment-options]：選定專案後的設備清單。
- [權限]：建單可選清單的角色與可見範圍。
- [建立回報單][create-error-report]：建單時的專案與設備驗證。

[入口]: ./README.md
[共通規則]: ./common.md
[權限]: ../../modules/projectManagement/permissions.md
[list-report-equipment-options]: ./list-report-equipment-options.md
[create-error-report]: ../errorReports/create-error-report.md
