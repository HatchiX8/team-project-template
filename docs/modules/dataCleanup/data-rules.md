# dataCleanup — 資料規則

> 資料清洗模組的資料規則草案。本模組通常不擁有業務主表，而是依政策刪除他模組資料；本檔不重列來源表型別／可空／預設／DB 約束。
>
> **文件狀態：已核准。**

## 適用範圍

清理選取條件、保留期限引用、刪除順序與跨儲存一致性。

不適用對象與 `binding_key` 否定邊界見 [overview.md]；本檔不重複敘述完整理由。

政策／條件／執行的歸屬總表見 [overview.md]「責任歸屬」。

## 相關資料表／對象

| 對象       | 來源模組／Schema                                                                                                            | 備註                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 舊稽核 Log | [accessRecords]：[`login_records` schema][login_records-schema]、[`api_request_records` schema][api_request_records-schema] | 現行保留天數見 [ADR-0002]（180 天）；執行時可經系統管理員變更並須先同步 ADR（見 [permissions.md]） |
| 附件       | [errorReports]：[`report_attachments` schema][report_attachments-schema]                                                    | 同上；DB 列與實體檔一併實體刪除（順序見「跨表一致性」）；可否清另依所屬回報單狀態（見「驗證」）    |

第一版清理對象以本表為準。日後若新增其他資料表（含回報單列本身），應修訂本表，並以 [ADR-0002]（或後繼 ADR）的保留天數為準；不含 [overview.md] 已排除的 `binding_key`，亦不含第一版的 `project_reports` 列。

本模組只執行逾齡批次清理。附件因回報單業務操作而刪除（隨單刪）由 [errorReports] 負責，不在本檔生命週期定案。

## 驗證

- 逾齡時間欄位：各清理對象一律以**該列**的 `create_time` 計算（第一版約定；日後若改用業務時間欄位須另修訂本檔）。
- 僅刪除同時滿足下列條件的資料：
  1. 已逾現行有效保留期限（以已同步之 [ADR-0002] 或後繼 ADR 為準；執行時變更規則見 [permissions.md]）。
  2. 通過該對象的額外條件（第一版如下）。
- 稽核 Log（`login_records`、`api_request_records`）：第一版**無**額外不可清條件；逾齡即可刪。
- 附件（`report_attachments`）：除逾齡外，所屬回報單（[`project_reports` schema][project_reports-schema]）的 `status` 必須為 `completed` 才可刪。`pending`、`processing` 的單，其附件即使逾齡也不可清（略過，見 [flows.md]）。
- 回報單列本身：第一版不納入清理對象。
- 清理工作必須可重跑：已刪除或不存在的列／檔再次執行時不得產生額外副作用，亦不得因此視為致命失敗；因狀態不可清而略過亦不視為致命失敗。
- 第一版不提供 dry-run。

## 唯一性語意

- 本模組無業務主檔唯一鍵。
- 第一版不新增清理工作稽核表／執行紀錄表；執行結果寫入執行期 Log（見「執行結果紀錄」）。

## 生命週期

- 稽核 Log：逾現行有效保留期限後由本模組做逾齡清理（文件值見 [ADR-0002]；執行時變更見 [permissions.md]）；無額外狀態條件。擁有模組說明見 [accessRecords 資料規則][accessRecords-data-rules]。
- 附件：逾現行有效保留期限，且所屬回報單為 `completed` 時，由本模組做逾齡清理；`pending`／`processing` 不可清。擁有模組說明見 [errorReports 資料規則][errorReports-data-rules]。
- 附件隨回報單刪除：見 [errorReports 資料規則][errorReports-data-rules]，非本模組逾齡流程。
- 逾齡刪除方式：直接實體刪除（稽核 Log 刪 DB 列；附件刪實體檔與 DB 列）。Log 與附件採同一策略。
- 清理不強制綁定備份完成；已清資料不可還原。

## 狀態機

- 無來源業務狀態機；流程語意見 [flows.md]。
- 第一版不實作清理 job 狀態模型（無 queued／running／succeeded／failed 狀態機）。

## 跨表一致性

- 附件必須 DB 列與實體檔一併處理（[ADR-0002]）。
- 刪除順序：先刪實體檔，成功後再刪 DB 列；若刪檔失敗，不得刪除該列（避免檔案殘留且列已消失）。
- 附件逾齡清理前必須依所屬回報單 `status` 判斷可否刪（見「驗證」）；不得刪除 `pending`／`processing` 單之附件。

## 執行結果紀錄

- 寫入執行期 Log，不另建稽核表。
- 僅記錄彙總：對象類型、筆數、成功／失敗、錯誤碼等；禁止寫入被刪資料內容本體（例如 IP、User-Agent、檔名全文）。
- 執行期 Log 欄位與禁止內容另須遵守 [後端 Log 規範][logging-docs]。

## 待確認事項

- `refresh_tokens` 已過期或已撤銷的列是否納入清理對象（2026-11-10 lineAuth 改為允許多台裝置同時登入時提出）。每次登入都會新增一列，目前沒有任何清理機制，資料列只增不減；若納入，須決定刪除條件（例如已過期或已撤銷滿 N 天）與保留期限是否另立 ADR。

## 關聯文件

- [overview.md]：模組概覽與責任歸屬。
- [flows.md]：執行流程。
- [permissions.md]：觸發與設定權限。
- [`api_request_records` schema][api_request_records-schema]：API 超限紀錄表。
- [`login_records` schema][login_records-schema]：登入紀錄表。
- [`report_attachments` schema][report_attachments-schema]：附件表。
- [`project_reports` schema][project_reports-schema]：回報單狀態（附件可否清之判斷依據；本模組第一版不刪此表）。
- [ADR-0002]：稽核 Log 與附件保留政策。
- [後端 Log 規範][logging-docs]：執行期檔案 Log。
- [accessRecords]：存取紀錄概覽。
- [accessRecords 資料規則][accessRecords-data-rules]：擁有模組生命週期（保留期限引用 ADR；清理由本模組執行）。
- [bindingCredentials]：憑證模組（否定邊界見 overview）。
- [errorReports]：回報概覽。
- [errorReports 資料規則][errorReports-data-rules]：附件生命週期。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[permissions.md]: ./permissions.md
[api_request_records-schema]: ../../schemas/api_request_records.md
[login_records-schema]: ../../schemas/login_records.md
[report_attachments-schema]: ../../schemas/report_attachments.md
[project_reports-schema]: ../../schemas/project_reports.md
[ADR-0002]: ../../decisions/ADR-0002-audit-log-attachment-retention.md
[logging-docs]: ../../../apps/server/docs/logging.md
[accessRecords]: ../accessRecords/overview.md
[accessRecords-data-rules]: ../accessRecords/data-rules.md
[bindingCredentials]: ../bindingCredentials/overview.md
[errorReports]: ../errorReports/overview.md
[errorReports-data-rules]: ../errorReports/data-rules.md
