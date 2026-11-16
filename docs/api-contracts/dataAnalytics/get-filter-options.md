# 取得公司與專案候選

> 提供統計頁兩個連動下拉選單所需的最小資料。
>
> **文件狀態：已核准。** 2026-11-10 工程師核准本輪統計分析修訂。

## Endpoint 與權限

`GET /api/analytics/filter-options`。依[共通認證與回應]授權。公司須至少有一個專案才列入候選。公司與專案候選均不限狀態。沒有專案的公司仍可透過有效公司 ID 查詢與匯出空彙總。

## Request 與驗證

無 path、query 或 body 參數。草案沿用既有查詢契約，未列參數回 `400 / INVALID_REQUEST`。

## Response

HTTP `200`。`data` 含以下兩個必有陣列，沒有可見候選時回空陣列。

| 欄位 | 元素欄位 |
| --- | --- |
| `companies` | `id` 為公司 UUID，`name` 為公司名稱字串 |
| `projects` | `id` 為專案 UUID，`code` 與 `name` 為專案代碼與名稱字串，`companyId` 為所屬公司 UUID |

元素欄位均必有且不可為 `null`。API 依公司名稱及專案代碼分別排序，名稱或代碼相同時以 ID 排定。前端沿用回傳順序。前端用 `companyId` 連動選項，並在切換公司時依[資料規則]保留或清空已選專案。查詢與匯出仍各自驗證當前權限。

## Error Code

格式錯誤回 `400 / INVALID_REQUEST`。登入失效、角色拒絕與其他共用錯誤依[共通認證與回應]。

## 範例

```http
GET /api/analytics/filter-options
Authorization: Bearer <accessToken>
```

```json
{
  "success": true,
  "data": {
    "companies": [{"id": "11111111-1111-4111-8111-111111111111", "name": "示範公司"}],
    "projects": [{"id": "22222222-2222-4222-8222-222222222222", "code": "ABC-001", "name": "示範專案", "companyId": "11111111-1111-4111-8111-111111111111"}]
  }
}
```

[共通認證與回應]: ./README.md#共通認證與回應
[資料規則]: ../../modules/dataAnalytics/data-rules.md#驗證
