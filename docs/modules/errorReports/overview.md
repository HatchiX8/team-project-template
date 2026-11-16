# errorReports（回報單模組）

> 說明錯誤回報單、附件與轉原廠工單相關模組的目的、責任與邊界。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策改為系統管理者建單供測試使用，同日工程師核准。先前版本：2026-11-05 依工程師決策修正目前承接者的改派說明、新增專案負責人，同日工程師核准。

## 適用範圍

- 適用：錯誤回報單的建立、受理、派工、處理追蹤、附件，以及轉原廠工單（`vendor_tickets`）與是否繼續追蹤轉原廠（`is_tracked`；與建工單無關）。
- 不適用：專案主檔與設備主檔維護（見 [projectManagement]）、統計報表（見 [dataAnalytics]）。

## 目的

集中管理客戶／現場回報的售後問題，支援專案接單人統一受理與派工、處理與完成追蹤，保存相關附件，並記錄轉原廠工單。

## 責任

- 回報單生命週期與狀態轉換（見 [flows.md]、[data-rules.md]）。
- 回報單與專案、設備、回報人（`user_id`）、目前承接者（`accepter_id`）的關聯語意。
- 回報附件的上傳、關聯與存取（逾齡清理見 [dataCleanup]；上傳限制見 [data-rules.md]）。
- 轉原廠工單與 `is_tracked`（細節見 [data-rules.md]）。
- LINE 通知觸發（見 [flows.md]）；派工之 Web 小鈴鐺通知見 [flows.md]（串接通知模組後實作）。

## 邊界與不負責事項

- 負責：回報單、附件與轉原廠工單的業務行為。
- 不負責：專案／設備主資料維護、統計彙總、舊附件批次清理、LINE 綁定本身。
- 專案與使用者採停用、不硬刪；本模組不因上游停用而刪除回報單資料（見 [data-rules.md]）。
- 第一版不提供刪除回報單（見 [permissions.md]）。

## 主要角色

| 角色 | 與本模組的關係 |
| --- | --- |
| 客戶（回報人） | 建立回報單／上傳附件；完成後可於時限內駁回（見 [flows.md]、[permissions.md]） |
| 專案接單人（`project_members.type = dispatcher`） | 統一受理尚未接單的回報單；受理後可自行處理，或指派同專案處理／備用人員；派工後仍可查看與再次改派 |
| 專案處理／備用人員（`handler`／`backup`） | 不可自行受理；被派工後成為該單目前承接者，可更新回報單、轉原廠與 `internal_reply` |
| 目前承接者（`accepter_id`） | 受理或派工後寫入；可更新回報單、轉原廠與 `internal_reply`；可被專案接單人或系統管理者改派（見 [permissions.md]） |
| 專案負責人（`projects.manager_user_id`） | 唯讀查看自己負責專案的回報單與下載附件；不能受理、派工或處理（見 [permissions.md]） |
| 系統管理者 | 可建立回報單／上傳附件（供系統測試使用，回報人為本人）；更新權同目前承接者；不可取代「僅專案接單人可受理」 |

細部操作矩陣見 [permissions.md]。名詞區分見 [flows.md]「名詞說明」。

## 上下游

| 方向 | 模組／系統 | 說明 |
| --- | --- | --- |
| 上游 | [lineAuth]、[projectManagement] | 需已綁定使用者與有效且 `active` 的專案／設備；`disabled` 專案禁止新建回報；接單／處理／備用名單見專案成員（`dispatcher`／`handler`／`backup`） |
| 下游 | [dataAnalytics] | 以回報單資料做統計 |
| 關聯 | [dataCleanup] | 舊附件逾齡清理 |
| 關聯 | LINE 通知 | 觸發時點與對象見 [flows.md] |
| 關聯 | Web 通知（小鈴鐺） | 派工通知被指派者；待通知模組串接，見 [flows.md] |

## 關聯文件

- [flows.md]：流程、狀態轉換與通知。
- [data-rules.md]：資料規則。
- [permissions.md]：權限與可見範圍。
- [`project_reports` schema][project_reports-schema]：資料表結構。
- [`report_attachments` schema][report_attachments-schema]：資料表結構。
- [`vendor_tickets` schema][vendor_tickets-schema]：轉原廠工單結構。
- [lineAuth]：LINE 身分驗證（登入與綁定）。
- [dataAnalytics]：統計報表。
- [dataCleanup]：逾齡清理。
- [projectManagement]：專案與成員。

[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[project_reports-schema]: ../../schemas/project_reports.md
[report_attachments-schema]: ../../schemas/report_attachments.md
[vendor_tickets-schema]: ../../schemas/vendor_tickets.md
[lineAuth]: ../lineAuth/overview.md
[dataAnalytics]: ../dataAnalytics/overview.md
[dataCleanup]: ../dataCleanup/overview.md
[projectManagement]: ../projectManagement/overview.md
