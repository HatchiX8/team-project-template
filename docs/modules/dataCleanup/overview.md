# dataCleanup（資料清洗模組）

> 說明舊稽核 Log、附件等過期資料清理模組的目的、責任與邊界。
>
> **文件狀態：草稿。** 內容依工程師提供的模組劃分整理；正式實作前須經工程師核准。

## 適用範圍

- 適用：對已約定對象（目前為稽核 Log、附件）執行過期清理，以及清理工作的執行邊界。
- 不適用：業務資料的日常 CRUD、紀錄寫入（見 [accessRecords]）、憑證核發／輪替／撤銷（見 [bindingCredentials]）；第一版亦不清理回報單（`project_reports`）列本身（日後若要清已完成單，另開範圍）。
- 不清理 `companies.binding_key`：該欄位不保留歷史值（覆寫即消失；撤銷設為 `NULL`），詳見 [bindingCredentials]。本否定邊界以本節為準，其他 dataCleanup 文件僅引用、不另述完整理由。

## 目的

依保留政策定期或手動清除過期資料，控制儲存成本與降低敏感資料暴露面。已清資料不保證可還原。

## 責任歸屬（政策／條件／執行）

| 主題 | 負責來源 | 說明 |
| --- | --- | --- |
| 稽核 Log、附件的保留天數 | [ADR-0002]；執行時可由系統管理員修改 | 現行文件值見 ADR；管理員可改執行時天數，但必須先完成 ADR 同步後再生效（見 [permissions.md]） |
| 額外不可清條件 | 資料擁有模組（[accessRecords]、[errorReports]） | 第一版約定見 [data-rules.md]「驗證」（Log 無額外條件；附件依回報單狀態）；條件變更應由擁有模組定案後同步本模組執行規則 |
| 選取、刪除執行、跨儲存一致性、排程／手動觸發 | 本模組 | 政策落地與執行；細節見 [data-rules.md]、[flows.md]、[permissions.md] |

本模組負責：

- 依現行有效保留天數與擁有模組條件執行逾齡清理（每日排程於維護窗口，或系統管理員手動觸發；見 [permissions.md]、[flows.md]）。
- 提供系統管理員修改 Log／附件執行時保留天數、以及批次大小的能力（保留天數須先同步 ADR 再生效；見 [permissions.md]）。
- 清理執行結果寫入執行期 Log（彙總欄位；見 [data-rules.md]、[permissions.md]）；第一版不建專用清理稽核表、不實作 job 狀態機。
- 執行時遵守 [data-rules.md] 已列之額外可刪／不可清條件。

本模組不負責：

- 決定業務狀態機、產生新附件。
- 隨回報單業務刪除而刪除附件（見 [errorReports]）；本模組只做逾齡批次清理。
- 第一版清理回報單（`project_reports`）列本身。
- 核發／輪替／撤銷 `binding_key`，或清理／還原歷史 `binding_key`（見上方適用範圍）。
- 在未同步 [ADR-0002]（或後繼 ADR）的情況下，讓執行時天數生效或長期與 ADR 衝突。

## 主要角色

| 角色 | 與本模組的關係 |
| --- | --- |
| 系統排程 | 於維護窗口執行每日清理 |
| 系統管理員 | 可手動觸發清理（可不限窗口）；可查看設定／結果；可修改執行時保留天數（須先同步 ADR）與批次大小 |

## 上下游

| 方向 | 模組／系統 | 說明 |
| --- | --- | --- |
| 保留天數（Log／附件） | [ADR-0002] | 現行 180 天；執行時可經管理員變更並須先同步 ADR |
| 擁有資料與額外條件 | [accessRecords]、[errorReports] | 提供可清對象；第一版額外條件見 [data-rules.md] |
| 執行環境 | [背景工作規範][background-jobs-docs] | 排程與設定存放見該規範及 [permissions.md] |
| 關聯影響 | [dataAnalytics] | 清理後歷史是否仍可重算：見該模組（不在本模組定案） |

## 關聯文件

- [flows.md]：清理執行流程。
- [data-rules.md]：選取條件、生命週期與跨儲存一致性。
- [permissions.md]：觸發與設定權限。
- [ADR-0002]：稽核 Log 與附件保留政策。
- [背景工作規範][background-jobs-docs]：背景工作規範。
- [accessRecords]：稽核紀錄擁有模組。
- [bindingCredentials]：憑證生命週期（本模組不清理歷史）。
- [dataAnalytics]：統計；清理後重算見該模組。
- [errorReports]：回報與附件擁有模組。

[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[ADR-0002]: ../../decisions/ADR-0002-audit-log-attachment-retention.md
[background-jobs-docs]: ../../../apps/server/docs/background-jobs.md
[accessRecords]: ../accessRecords/overview.md
[bindingCredentials]: ../bindingCredentials/overview.md
[dataAnalytics]: ../dataAnalytics/overview.md
[errorReports]: ../errorReports/overview.md
