# dataCleanup — 流程

> 資料清洗執行流程草案。
>
> **文件狀態：草稿。**

## 適用範圍

dataCleanup 的排程或手動清理步驟。不含各業務模組的建立／核發／寫入流程。不適用對象見 [overview.md]。

## 排程與批次

- 執行頻率：每日一次。
- 批次大小：每批上限 1000 筆（系統管理員可調；存放與權限見 [permissions.md]）。
- 維護窗口：自動排程僅得在維護窗口執行；窗口之時段由維運約定。系統管理員手動觸發不受窗口限制（見 [permissions.md]）。

## 正常流程

1. 依每日排程（於維護窗口）或系統管理員手動觸發啟動清理工作（權限見 [permissions.md]）。
2. 依政策選出可清對象：以現行有效保留天數判斷（文件值見 [ADR-0002]，目前為稽核 Log、附件；執行時變更須先同步 ADR，見 [permissions.md]）。逾齡時間欄位為 `create_time`（見 [data-rules.md]）。再套用額外不可清條件（見 [data-rules.md]「驗證」：稽核 Log 無額外條件；附件僅所屬回報單為 `completed` 時可清）。每批最多處理約定筆數。
3. 直接實體刪除：稽核 Log 刪 DB 列；附件先刪實體檔，成功後再刪 DB 列（見 [data-rules.md]）。本流程僅處理逾齡批次清理，不含隨回報單業務刪除，亦不刪回報單列本身。
4. 將執行結果寫入執行期 Log（僅彙總；見 [data-rules.md]、[permissions.md]）。

## 例外流程

| 情境 | 預期處理 |
| --- | --- |
| 附件所屬回報單為 `pending`／`processing` | 略過該附件，不刪除；不視為致命失敗 |
| 刪除附件實體檔失敗 | 不刪該列；記失敗彙總後可於後續可重跑中再試 |
| 清理期間系統忙碌 | 依批次上限分批；不另定 dry-run |
| 排程於維護窗口外被觸發 | 不執行排程；應於窗口內執行 |
| 非管理員手動觸發 | 拒絕（見 [permissions.md]） |

## 狀態變化

- 本模組不維護來源業務狀態機（不改變回報單、專案等業務狀態定義；僅依政策實體刪除資料）。
- 第一版不實作清理 job 狀態模型。

## 跨模組互動

- [accessRecords]、[errorReports]：擁有資料；第一版額外可刪／不可清條件見 [data-rules.md]。附件「隨單刪除」由 [errorReports] 負責；本模組只做逾齡清理，不清理回報單列。
- [bindingCredentials]：不在清理對象內；見 [overview.md]。
- [dataAnalytics]：來源被清理後，歷史統計是否仍可重算：見 [dataAnalytics] 文件，不在本檔定案。

## 關聯文件

- [overview.md]：模組概覽與責任歸屬。
- [data-rules.md]：選取條件、刪除方式與補償。
- [permissions.md]：觸發與設定權限。
- [ADR-0002]：稽核 Log 與附件保留政策。
- [accessRecords]：稽核紀錄擁有模組。
- [bindingCredentials]：憑證模組（否定邊界見 overview）。
- [dataAnalytics]：統計；清理後重算見該模組。
- [errorReports]：回報與附件擁有模組。

[overview.md]: ./overview.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[ADR-0002]: ../../decisions/ADR-0002-audit-log-attachment-retention.md
[accessRecords]: ../accessRecords/overview.md
[bindingCredentials]: ../bindingCredentials/overview.md
[dataAnalytics]: ../dataAnalytics/overview.md
[errorReports]: ../errorReports/overview.md
