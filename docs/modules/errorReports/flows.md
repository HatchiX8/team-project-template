# errorReports — 流程

> 回報單、附件與轉原廠工單的正常／例外流程，以及 LINE／派工通知觸發。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策新增建立回報單的操作紀錄（`create`），並改為系統管理者建單供測試使用、回報人為建單者本人，同日工程師核准。先前版本：2026-11-05 依工程師決策更新處理回覆規則、駁回後保留處理回覆、駁回後可維護轉原廠工單、派工說明與系統管理者代建回報人，同日工程師核准。

## 適用範圍

errorReports 模組內回報單建立、受理、派工、狀態變更、附件與轉原廠處理；不含專案主檔維護（見 [projectManagement]）。  
操作授權見 [permissions.md]；欄位驗證與生命週期見 [data-rules.md]。

## 名詞說明

| 名詞 | 意義 |
| --- | --- |
| 專案接單人 | 該專案 `project_members.type = dispatcher` 的成員；統一執行受理，並可於受理後派工 |
| 處理／備用人員 | 該專案 `project_members.type` 為 `handler`／`backup` 的成員；不可自行受理，經派工後可成為目前承接者 |
| 目前承接者 | 回報單 `accepter_id` 對應使用者；受理時寫入執行受理的專案接單人；派工後改為被指派的處理／備用 |

專案接單人的成員 type 不因受理或派工而改變；與 `accepter_id` 是不同概念（見 [projectManagement]）。

## 正常流程

1. 具備權限的使用者（客戶或系統管理者）選擇啟用中（`projects.status = active`）的專案與設備，建立回報單；可選專案與設備清單由 [projectManagement 提供][projectManagement-report-options]（客戶只列自己公司的 `active` 專案，系統管理者可選全部專案），本模組建單時仍須驗證（設備依 schema 為必填，見 [`project_reports` schema][project_reports-schema]）。`user_id` 與 `create_id` 均為回報人，即建單的登入者本人；系統管理者建單供系統測試使用（見 [data-rules.md]）。`accepter_id` 為 `NULL`，`status` 為 `pending`，`reject_quota` 為 `1`，`reject_reason` 為 `NULL`，並新增操作紀錄 `create`（見下方「操作紀錄」）。專案為 `disabled` 時拒絕建立。
2. 可選上傳附件並關聯至該回報單（上傳角色見 [permissions.md]；類型／大小／數量見 [data-rules.md]）。
3. 系統以 LINE 通知該專案的接單人（`dispatcher`；見下方「LINE 通知」）。事件與時點與先前流程相同，僅通知對象改為專案接單人。
4. 該專案的接單人按「受理」：寫入 `accepter_id`（執行受理者），狀態改為 `processing`，並新增操作紀錄 `accept`（見下方「操作紀錄」）；並以 LINE 通知客戶（回報人）。未派工前，由該接單人持續自行處理。
5. 受理後，專案接單人可於系統將該單指派給同專案的處理或備用人員，並可填寫派工說明（`dispatch_desc`；寫入細節見 [data-rules.md]）：`accepter_id` 改為被指派者，並新增操作紀錄 `dispatch`；被指派者直接承接，不須再次確認接單。派工以 Web 小鈴鐺通知被指派者（非 LINE；待通知模組串接）。專案接單人派工後仍可查看該單並再次改派。
6. 目前承接者或系統管理者更新處理回覆（`issue_reason` 問題原因、`resolution_result` 處理結果，客戶可見；只能在 `processing` 時儲存）、`internal_reply`（內部備註，客戶不可見）與狀態；必要時由專案接單人或系統管理者改派目前承接者（目標資格見 [permissions.md]）。
7. 目前承接者或系統管理者將狀態設為 `completed`，並寫入 `complete_time`，新增操作紀錄 `complete`。結案時 `issue_reason` 與 `resolution_result` 都必須為非空字串（見 [data-rules.md]）。系統以 LINE 通知客戶，並附駁回操作入口。完成後可手動設定 `is_tracked`（表示是否繼續追蹤轉原廠單；與是否建立／撰寫工單無關，見 [data-rules.md]）。
8. 若需轉原廠：母單已為 `completed` 後，由目前承接者或系統管理者建立 `vendor_tickets`（一單至多一筆）；可再修改工單 `content`／`complete_time` 或刪除工單。不因 `is_tracked` 決定能否建單；`is_tracked` 與工單 `complete_time` 均不隨建／刪工單或母單狀態自動連動（見 [data-rules.md]）。
9. 客戶駁回已完成單：條件與欄位變更見下方「已確認的轉換」及 [data-rules.md]；成功時新增操作紀錄 `reject`，並以 LINE 通知目前承接者（`accepter_id`）。處理回覆（`issue_reason`、`resolution_result`）保留原值，不清空；既有 `vendor_tickets` 保留，回到 `processing` 期間仍可修改或刪除（見 [data-rules.md]）。

## 例外流程

| 情境 | 預期處理 |
| --- | --- |
| 專案不存在或無權存取 | 拒絕建立 |
| 專案為 `disabled` | 拒絕建立 |
| 設備不屬於該專案 | 拒絕建立 |
| 附件類型／大小／數量不符 | 拒絕上傳（見 [data-rules.md]） |
| 非專案接單人嘗試受理 | 拒絕 |
| 處理／備用嘗試自行受理 | 拒絕 |
| 非目前承接者且非系統管理者嘗試更新回報單／轉廠單／`internal_reply` | 拒絕 |
| 無權派工／改派者嘗試變更 `accepter_id` | 拒絕 |
| 派工／改派目標非該專案處理／備用 | 拒絕 |
| 於非 `completed` 設定 `is_tracked` | 拒絕 |
| 回報單非 `processing` 時儲存處理回覆 | 拒絕 |
| 結案時 `issue_reason` 或 `resolution_result` 未填或為空字串 | 拒絕 |
| 回報單非 `completed` 仍建轉原廠 | 拒絕 |
| 母單非 `completed` 時嘗試新建轉原廠（含駁回後） | 拒絕 |
| 客戶駁回但 `reject_quota` 為 `0` | 拒絕 |
| 客戶駁回但未填或空字串 `reject_reason` | 拒絕 |
| 客戶駁回但已逾 `complete_time` 起 24 小時 | 拒絕 |
| 嘗試刪除回報單 | 拒絕（第一版不提供） |
| 建立後 15 分鐘仍為 `pending` | LINE 通知該專案接單人一次（見「LINE 通知」） |

## 狀態變化

回報單狀態取值見 [`project_reports` schema][project_reports-schema]（本檔不重列型別／預設）。無 `closed`。

| 中文 | ENUM | 說明（摘自 schema） |
| --- | --- | --- |
| 尚未接受 | `pending` | 已建立，尚未有人接手 |
| 處理中 | `processing` | 已接手並正在處理；亦含客戶駁回後 |
| 已完成 | `completed` | 確認問題已解決 |

### 已確認的轉換（第一版僅下列路徑）

| 從 | 到 | 條件／操作者 |
| --- | --- | --- |
| `pending` | `processing` | 專案接單人（`dispatcher`）受理；寫入 `accepter_id` |
| `processing` | `completed` | 目前承接者或系統管理者；須寫入 `complete_time`；`issue_reason` 與 `resolution_result` 都必須為非空字串 |
| `completed` | `processing` | 客戶駁回；須 `reject_quota > 0`、非空 `reject_reason`，且在 `complete_time` 起 24 小時內；`reject_quota` −1；清空 `complete_time`；維持 `accepter_id`；保留處理回覆 |

第一版禁止其他狀態轉換（含 `processing`→`pending`、非客戶駁回的 `completed` 重開）。  
派工／改派只變更 `accepter_id`，不單獨構成狀態轉換。

## LINE 通知

接單前相關事件的觸發時點與計數規則照舊；通知對象改為該專案接單人（`dispatcher`），不再通知處理／備用人員。

| 事件 | 通知對象 | 條件／內容 |
| --- | --- | --- |
| 新建回報單 | 該專案接單人（`dispatcher`） | 不含專案負責人；不含處理／備用 |
| 受理 | 客戶（回報人） | — |
| 逾時未接單 | 該專案接單人（`dispatcher`） | 建立後 15 分鐘仍為 `pending` 時觸發；同一回報單僅一次 |
| 設為完成 | 客戶（回報人） | 附駁回操作入口；駁回時限見上方狀態轉換 |
| 駁回成功 | 目前承接者（`accepter_id`） | — |

上表各事件於 LINE 寄出成功時，均計入該單 `message_send_count`（+1）；第一版不設次數上限擋通知（見 [data-rules.md]）。

## 派工通知（Web 小鈴鐺）

| 事件 | 通知對象 | 條件／內容 |
| --- | --- | --- |
| 派工／改派目前承接者 | 被指派的處理／備用 | 非 LINE；待導入通知模組後串接 |

派工通知不計入 `message_send_count`。

## 操作紀錄

下列操作成功時，必須與回報單異動在同一交易新增一筆 [`report_logs`][report_logs-schema]，供詳情頁的處理紀錄時間軸使用；操作被拒絕時不新增。

| 操作 | `type` | `user_id` 記錄 |
| --- | --- | --- |
| 建立回報單 | `create` | 回報人 |
| 受理 | `accept` | 受理的專案接單人 |
| 派工／改派 | `dispatch` | 被指派者 |
| 結案 | `complete` | 結案者 |
| 客戶駁回 | `reject` | 駁回的回報人 |

- 實際執行動作的使用者記錄於 `create_id`；派工時即執行派工者，建立時即建單者本人。
- 欄位與資料規則見 [data-rules.md]。

## 跨模組互動

- [projectManagement]：回報單必須隸屬有效且 `active` 的專案（`disabled` 禁止新建）；設備須為該專案設備；接單／處理／備用見該模組（`project_members.type`：`dispatcher`／`handler`／`backup`）。
- [lineAuth]：回報人與目前承接者須為有效使用者。
- [dataAnalytics]：完成／處理時效等指標來源。
- [dataCleanup]：附件逾齡清理。第一版不刪回報單；日後隨單刪規則見 [data-rules.md]。

## 關聯文件

- [overview.md]：模組概覽。
- [data-rules.md]：資料規則。
- [permissions.md]：權限。
- [`project_reports` schema][project_reports-schema]：資料表結構。
- [`report_attachments` schema][report_attachments-schema]：資料表結構。
- [`report_logs` schema][report_logs-schema]：操作紀錄結構。
- [`vendor_tickets` schema][vendor_tickets-schema]：轉原廠工單結構。
- [errorReports API Contract][api-pending]：API 介面。
- [lineAuth]：LINE 身分驗證（登入與綁定）。
- [dataAnalytics]：統計報表。
- [dataCleanup]：逾齡清理。
- [projectManagement]：專案與成員。

[overview.md]: ./overview.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[project_reports-schema]: ../../schemas/project_reports.md
[report_attachments-schema]: ../../schemas/report_attachments.md
[report_logs-schema]: ../../schemas/report_logs.md
[vendor_tickets-schema]: ../../schemas/vendor_tickets.md
[api-pending]: ../../api-contracts/errorReports/README.md
[lineAuth]: ../lineAuth/overview.md
[dataAnalytics]: ../dataAnalytics/overview.md
[dataCleanup]: ../dataCleanup/overview.md
[projectManagement]: ../projectManagement/overview.md
[projectManagement-report-options]: ../projectManagement/flows.md#客戶建單的可選清單
