# 匯出統計 Excel

> 依畫面上次成功查詢的已套用條件，即時產生可直接下載的 Excel。
>
> **文件狀態：已核准。** 2026-11-10 工程師核准本輪統計分析修訂。

## Endpoint 與權限

`GET /api/analytics/export`。依[共通認證與回應]及[查詢統計]重新驗證當前權限。

## Request 與驗證

query 使用[查詢統計]的欄位及驗證規則，但 `startDate`、`endDate` 均必填，須傳查詢回應中實際套用的日期。`companyId`、`projectId` 若在已套用條件中為 `null`，則省略對應參數。無 path 或 body 參數。

## Response 與行為

- HTTP `200`。Body 直接回傳 `.xlsx` 檔案，`Content-Type` 為 `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`。`Content-Disposition` 以 `attachment` 附上下載檔名。
- 依相同篩選、分組與指標口徑即時重算。檔案包含分組與整體合計，資料及時間變動可使數字與畫面上次查詢不同。結果限彙總資料。分組列沿用[查詢統計]的排序。
- 直接產檔下載，不建立匯出任務或保存檔案。

活頁簿依序包含「分組名稱」、「回報單件數」、「平均接單時數」、「逾時未接單次數」。件數欄使用整數。平均接單時數儲存原始數值並顯示兩位小數，無可計算樣本時留白。整體零筆時只有整體合計，兩個件數為 `0`，平均接單時數留白。

## Error Code

驗證與授權錯誤依[查詢統計]。缺少起日或訖日回 `400 / INVALID_REQUEST`。失敗回共用 JSON 錯誤外層。

## 範例

```http
GET /api/analytics/export?groupBy=month&startDate=2026-11-01&endDate=2026-11-09
Authorization: Bearer <accessToken>
```

```http
HTTP/1.1 200 OK
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="analytics.xlsx"
```

[共通認證與回應]: ./README.md#共通認證與回應
[查詢統計]: ./get-summary.md
