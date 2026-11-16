# 查詢統計

> 依套用條件即時回傳分組彙總與整體合計，供同頁表格及卡片共用。
>
> **文件狀態：已核准。** 2026-11-10 工程師核准本輪統計分析修訂。

## Endpoint 與權限

`GET /api/analytics/summary`。依[共通認證與回應]授權。

## Request 與驗證

僅接受下列 query 參數。無 path 或 body 參數。草案以省略表示未選擇，空字串、重複參數與未知欄位視為格式錯誤。

| Query | 型別 | 必填 | 規則 |
| --- | --- | --- | --- |
| `companyId` | UUID 字串 | 否 | 指定時必須存在 |
| `projectId` | UUID 字串 | 否 | 指定公司時，專案必須屬於該公司 |
| `startDate` | `YYYY-MM-DD` | 與 `endDate` 同傳 | 有效日曆日期 |
| `endDate` | `YYYY-MM-DD` | 與 `startDate` 同傳 | 起日不得晚於訖日，期間上限依[資料規則] |
| `groupBy` | `company`、`project` 或 `month` | 是 | 依公司、專案或台北曆月分組 |

只指定存在但沒有專案的公司，且其他條件有效時，回傳空彙總。

兩個日期均省略時，由後端以台北時間套用本月 1 日至查詢當日。起訖皆包含當天。前端的預設分組為 `company`，請求仍傳 `groupBy`。

## Response

HTTP `200`。`data` 下列欄位均必有，查詢結果不分頁。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `appliedFilters` | object | `companyId`、`projectId` 為 UUID 字串或 `null`，`startDate`、`endDate` 為實際套用日期，`groupBy` 為所選分組。五個子欄位均必有。 |
| `rows` | array | 每列含 `key`、`label` 及三項指標。`key` 為公司 UUID、專案 UUID 或 `YYYY-MM`。`label` 為顯示字串。 |
| `total` | object | 依全體符合條件的回報單計算三項指標。 |

| 指標欄位 | 型別 | 口徑 |
| --- | --- | --- |
| `count` | 非負整數 | 回報單件數 |
| `averageHours` | 數字或 `null` | 平均接單時數，無可計算樣本時為 `null` |
| `overdueCount` | 非負整數 | 逾時未接單件數 |

三項指標欄位均必有。依[資料規則]以期間內建立的回報單為母體，使用最早的現行 `accept` 事件計算接單時數。平均接單時數不做固定小數位的四捨五入。合計使用所有符合條件的回報單重新計算。`rows` 只含有回報單的分組，整體零筆時回空陣列，兩個件數為 `0`，平均接單時數為 `null`。公司分組依名稱排序，專案分組依代碼排序，同值以 ID 排定。月份分組由舊到新排序。畫面與匯出使用同一套排序規則。

## Error Code

| HTTP | Code | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 請求格式或篩選條件無效，例如期間不合法、公司不存在、已存在的專案與公司不符 |
| 403 | `FORBIDDEN` | 角色無權使用統計 |
| 404 | `PROJECT_NOT_FOUND` | 格式有效的專案 ID 不存在 |

先驗證登入與角色，再驗證請求格式及專案是否存在。回覆公司與專案不符前，須先確認該專案存在。其他錯誤沿用[共通認證與回應]。

## 範例

```http
GET /api/analytics/summary?groupBy=month&startDate=2026-11-01&endDate=2026-11-09
Authorization: Bearer <accessToken>
```

```json
{
  "success": true,
  "data": {
    "appliedFilters": {"companyId": null, "projectId": null, "startDate": "2026-11-01", "endDate": "2026-11-09", "groupBy": "month"},
    "rows": [{"key": "2026-11", "label": "2026/11", "count": 2, "averageHours": 0.5, "overdueCount": 1}],
    "total": {"count": 2, "averageHours": 0.5, "overdueCount": 1}
  }
}
```

[共通認證與回應]: ./README.md#共通認證與回應
[資料規則]: ../../modules/dataAnalytics/data-rules.md
