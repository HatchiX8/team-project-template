# 統計分析 API

> 提供統計分析頁的候選選項、即時彙總與 Excel 下載契約。
>
> **文件狀態：已核准。** DA-03 首次自動查詢修訂。前一版本於 2026-11-10 經工程師核准。

## 端點

| Method | Path | 用途 |
| --- | --- | --- |
| GET | `/api/analytics/filter-options` | [取得公司與專案候選] |
| GET | `/api/analytics/summary` | [查詢統計] |
| GET | `/api/analytics/export` | [匯出 Excel] |

首次進頁時，前端取得公司與專案候選，並依[模組流程]以預設條件自動呼叫[查詢統計]一次。後續編輯篩選條件時，前端在使用者按下「查詢」後才送出。每次查詢成功後，前端保留回應中的 `appliedFilters` 供匯出使用。

## 共通認證與回應

- 使用 `Authorization: Bearer <accessToken>`，依[受保護 API 權限]驗證身分與當前帳號狀態。
- `admin`、`analyst` 可進入統計分析頁並查詢及匯出全部專案。其他角色回 `403 / FORBIDDEN`。候選、查詢及匯出均採[統計權限]，不沿用來源模組的明細授權。
- JSON 成功與錯誤外層、通用錯誤碼及日期格式依[共用規範]。Excel 成功回應採[既有下載契約]的檔案回應慣例。

[取得公司與專案候選]: ./get-filter-options.md
[查詢統計]: ./get-summary.md
[匯出 Excel]: ./export-summary.md
[模組流程]: ../../modules/dataAnalytics/flows.md
[統計權限]: ../../modules/dataAnalytics/permissions.md
[受保護 API 權限]: ../../modules/lineAuth/permissions.md#受保護-apimiddleware
[共用規範]: ../../project/conventions.md
[既有下載契約]: ../errorReports/download-report-attachment.md
