# dataAnalytics — 流程

> 說明統計報表的查詢、匯出與例外處理流程。
>
> **文件狀態：已核准。** DA-03 首次自動查詢修訂。前一版本於 2026-11-10 經工程師核准，涵蓋查詢、篩選選項與 Excel 匯出流程。

## 適用範圍

dataAnalytics 的查詢、篩選與匯出；不含來源資料維護（見 [projectManagement]、[errorReports]、[orgMaintenance]）。

## 前端原型交付紀錄

- 原型以固定資料展示篩選、分組、統計結果、驗證訊息與空資料狀態。
- 原型的 Excel 匯出入口為停用狀態。正式功能依下方正常流程。

## 正常流程

### 查詢並於畫面呈現

1. 首次進頁載入公司與專案候選，預填台北時間本月 1 日至今天，預設涵蓋全部公司與專案，並依公司分組。前端以這組預設條件自動送出一次統計查詢。之後可調整公司、專案、期間及分組方式（依公司、依專案或依月份），按下「查詢」才送出。不另選報表類型。
2. 系統確認使用者角色與可見範圍（見 [permissions.md]）。
3. 系統驗證篩選條件（見 [data-rules.md]「驗證」）；不通過時依下方例外流程拒絕。
4. 系統即時彙總來源資料，依所選分組逐列產生結果，只列有回報單的分組（指標定義見 [data-rules.md]「指標定義」）。
5. 同頁呈現回報單件數、平均接單時數、逾時未接單次數三項指標，以及依所選分組的結果與整體合計；不分頁。

- 編輯中的條件與已套用條件分開。首次自動查詢或後續手動查詢成功後，才更新已套用條件與結果。驗證失敗時顯示訊息，保留原有的已套用條件與結果。
- 整體零筆時查詢仍成功，回傳空分組。合計的回報單件數與逾時未接單次數均為 `0`，平均接單時數為 `null`。
- 統計模組以單一端點回傳公司與專案候選。候選範圍依[資料規則][data-rules.md]，排序依[候選契約]。前端依 `companyId` 連動。
- 公司與專案選項連動；切換公司時清空不相符的已選專案，細則見 [data-rules.md]「驗證」。
- 統計結果的表格／卡片切換依[前端 RWD 設計規範]，兩種呈現使用相同分組與指標。

### 匯出報表

1. 使用者以畫面結果已套用的篩選條件與分組方式要求匯出。期間使用該次查詢實際套用的起訖日。
2. 系統重新驗證權限與條件，於匯出當下依「查詢並於畫面呈現」第 2～4 步重算。
3. 系統產生 Excel（`.xlsx`）檔並直接下載，內容只含彙總結果。匯出沿用畫面已套用的條件與統計口徑，數字以重算當下為準。欄位與呈現依[匯出契約]。
4. 不建立匯出任務，也不保存匯出檔。

## 例外流程

| 情境 | 處理 |
| --- | --- |
| 篩選條件無效（含公司不存在、專案不屬於指定公司、只填期間起訖日其中一欄、起日晚於訖日、期間超過一曆年） | 拒絕 |
| 格式有效的 `projectId` 不存在 | 查詢與匯出均回 `404 / PROJECT_NOT_FOUND` |
| 角色無權使用本模組 | 拒絕 |
| 嘗試經本模組修改來源業務資料 | 拒絕（非本模組職責） |

- 期間上限 1 年，結果只含彙總數字且不分頁，因此不另設「資料量過大」處理。
- 匯出只含彙總數字，不含個人資料或回報單內容，因此不另設「匯出敏感欄位」的遮罩或拒絕處理。

## 狀態變化

- 本模組無業務狀態機（不維護回報單、專案等來源實體的狀態轉換）。
- 不建立報表工作或匯出任務，沒有作業狀態。

## 跨模組互動

- [errorReports]、[projectManagement]、[orgMaintenance]：只讀來源。
- [dataCleanup]：來源資料清理對統計的影響見 [data-rules.md]「生命週期」。

## 關聯文件

- [overview.md]：模組概覽。
- [data-rules.md]：指標定義、驗證與資料來源。
- [permissions.md]：權限。
- [dataCleanup]：資料清理。
- [errorReports]：回報單來源資料。
- [orgMaintenance]：公司來源資料。
- [projectManagement]：專案來源資料。

[overview.md]: ./overview.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[dataCleanup]: ../dataCleanup/overview.md
[errorReports]: ../errorReports/overview.md
[orgMaintenance]: ../orgMaintenance/overview.md
[projectManagement]: ../projectManagement/overview.md
[前端 RWD 設計規範]: ../../../apps/web/docs/responsive-design.md#統計分析結果呈現
[候選契約]: ../../api-contracts/dataAnalytics/get-filter-options.md
[匯出契約]: ../../api-contracts/dataAnalytics/export-summary.md
