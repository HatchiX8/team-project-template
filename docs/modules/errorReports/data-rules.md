# errorReports — 資料規則

> 回報單模組的資料規則。個別表欄位見 schema，本檔不重列型別／可空／預設／DB 約束。
>
> **文件狀態：已核准。** 2026-11-13 依工程師決策新增 `project_reports.overdue_status`（逾期狀態）規則，同日工程師核准。先前版本：2026-11-06 依工程師決策將轉原廠工單的 `content` 納入去除前後空白規則，同日工程師核准。先前版本：2026-11-05 依工程師決策新增建立回報單的操作紀錄（`create`），並改為系統管理者建單供測試使用、回報人為建單者本人，同日工程師核准。先前版本：2026-11-05 依工程師決策更新處理回覆、文字欄位空白處理、派工說明、駁回後轉原廠工單維護與系統管理者代建回報人，同日工程師核准。

## 適用範圍

errorReports 模組擁有的回報單、附件、操作紀錄與轉原廠工單業務資料規則。

## 相關資料表

| 表 | Schema | 備註 |
| --- | --- | --- |
| `project_reports` | [`project_reports` schema][project_reports-schema] | 問題回報單（母）；含 `accepter_id`（目前承接者） |
| `report_attachments` | [`report_attachments` schema][report_attachments-schema] | 回報附件 |
| `report_logs` | [`report_logs` schema][report_logs-schema] | 回報單操作紀錄（建立、受理、派工、結單、駁回） |
| `vendor_tickets` | [`vendor_tickets` schema][vendor_tickets-schema] | 轉原廠工單（子；與回報單一對一） |

## 驗證

- 建立回報單時必須關聯有效且 `status = 'active'` 的 `project_id`，以及有效 `equipment_id`（schema 均為必填）。專案為 `disabled` 時禁止新建回報；既有回報單不因專案停用而刪除。
- `user_id` 為回報人，即建單的登入者本人；`create_id` 語意同為回報人（與 `user_id` 同人）。回報人不由請求指定。
  - 客戶建單：一般的問題回報。
  - 系統管理者建單：供系統測試使用，回報人為該系統管理者本人。
- 文字欄位的前後空白：`project_reports` 的 `content`、`issue_reason`、`resolution_result`、`internal_reply`、`reject_reason`，以及 `vendor_tickets.content`，寫入前必須先去除前後空白，再檢查是否為空字串，並儲存去除後的值。去除後為空字串時視同空字串，依各欄位規則拒絕。
- `content` 為客戶提出的問題描述，不可為空字串（應用層／本模組規則；見 schema 摘要）。
- `issue_reason`（問題原因）與 `resolution_result`（處理結果）是給客戶看的處理回覆，由目前承接者或系統管理者寫入：
  - 可空（`NULL`＝尚未填寫）；寫入／更新時必須為非空字串，禁止空字串；清空時必須設為 `NULL`。
  - 只有回報單為 `processing` 時可以儲存；`pending`、`completed` 時拒絕。
  - 結案時兩欄都必須為非空字串（見 [flows.md]）。
  - 客戶駁回成功時保留兩欄原值，不清空。
- `dispatch_desc`（派工說明）可空（`NULL`＝沒有說明）；派工／改派時由專案接單人或系統管理者寫入（操作者見 [permissions.md]）：
  - 有提供說明時，先去除前後空白再儲存；去除後為空字串時存為 `NULL`，不拒絕請求。
  - 明確清空時存為 `NULL`。
  - 改派時未提供說明，保留上一次的說明。
  - 不對客戶顯示。
- `accepter_id`：未受理前必須為 `NULL`；受理時寫入執行受理的專案接單人（該專案 `project_members.type = dispatcher`），狀態改為 `processing`；未派工前由該人持續承接。受理後允許派工／改派（操作者見 [permissions.md]）：目標必須為該專案之處理或備用人員（`handler`／`backup`），寫入後成為目前承接者，不須再次確認接單。客戶駁回後維持原目前承接者，不清空。
- `internal_reply`（畫面上的「內部備註」，不對客戶顯示）可空（`NULL`＝尚未填內部回覆）；由目前承接者或系統管理者寫入。寫入／更新時必須為非空字串；禁止空字串。清空時必須設為 `NULL`。
- 附件必須關聯有效回報單。上傳限制：
  - 允許副檔名：`jpg`／`jpeg`、`png`、`webp`、`gif`、`mp4`、`webm`、`mov`、`xls`、`xlsx`、`pdf`、`txt`、`doc`、`docx`、`sql`、`ppt`、`pptx`。不在清單者拒絕上傳。MIME 由實作對應上述副檔名。
  - 單檔大小必須 ≤ 20MB。
  - 每一回報單至多 5 個附件。
  - SQL 僅作為附件存檔；系統禁止執行上傳之 SQL 內容。
  - 草稿 [`report_attachments` schema][report_attachments-schema] 已含 `path`、檔名、`mime_type`、`size_bytes` 等欄位；內容雜湊是否入表本次不定。
- `message_send_count`：本回報單相關 LINE 通知於寄出成功時 +1。計入事件：新建、受理、逾時未接單、完成、駁回成功（見 [flows.md]）。派工之 Web 小鈴鐺通知不計入。第一版不設應用層次數上限，不得因計數擋下通知。schema 若仍寫「至多 2」，以本模組規則為準，並須另行更新 schema。
- 轉原廠工單必須關聯有效回報單；建立時回報單必須已為 `completed`（不檢查 `is_tracked`）；`content` 必填，去除前後空白後不可為空字串；允許事後修改 `content`／`complete_time`。母單非 `completed` 時禁止新建（含客戶駁回後）；既有工單列保留，母單為 `processing`（駁回後）時仍可修改或刪除，操作者見 [permissions.md]。
- `project_reports.complete_time`：可空，預設 `NULL`；狀態改為 `completed` 時寫入；客戶駁回至 `processing` 時清空為 `NULL`。
- `project_reports.reject_quota`：不可空，預設 `1`；客戶駁回成功時 −1；為 `0` 時拒絕再駁回。非負由 DB `UNSIGNED` 保證。
- `project_reports.reject_reason`：可空，預設 `NULL`；客戶駁回時必填且不可為空字串；另須在母單 `complete_time` 起算 24 小時內（見 [flows.md]）。單欄存放；日後若開放複數次駁回，由應用層對該字串展開／累加。再次設為 `completed` 時不清空本欄。
- `vendor_tickets.complete_time`：可空，預設 `NULL`；由目前承接者或系統管理者手動填寫或清空；與母單狀態無自動連動。
- 操作紀錄（`report_logs`）：建立回報單、受理、派工／改派、結單、駁回成功時，必須與該次回報單異動在同一交易新增一筆；操作失敗時不得留下紀錄。`type` 依序為 `create`、`accept`、`dispatch`、`complete`、`reject`。
  - `user_id`：`create` 記錄回報人（即 `project_reports.user_id`）；`dispatch` 記錄被指派者（即派工後的 `accepter_id`）；其餘類型記錄執行該動作的使用者。
  - 實際執行動作的使用者記錄於基礎欄位 `create_id`（含執行派工者）。`create` 紀錄的 `user_id` 與 `create_id` 都是建單者本人。
- `project_reports.overdue_status`（逾期狀態）：不可空，預設 `false`，表示是否已發送逾時未接單通知。
  - 逾時未接單排程只對 `overdue_status = false` 的單發送；發送後改為 `true`，之後同一單不再發送（見 [flows.md]「LINE 通知」與[逾時未接單排程][overdue-schedule]）。
  - 只由該排程寫入；不提供 API 修改，受理、派工、結案、駁回都不改寫本欄。
  - 本欄只表示已發送，不代表收件人已收到；推播失敗或結果不明時仍為 `true`，不補送。
- `is_tracked`：是否繼續追蹤轉原廠單。與是否開啟／撰寫（建立）`vendor_tickets` 無關，亦與建立回報單無關。僅於狀態為 `completed` 之後，由目前承接者或系統管理者手動設定或變更；`pending`／`processing` 禁止改寫。建立或刪除 `vendor_tickets` 不得自動改寫本欄。

## 唯一性語意

- 回報單業務單號 `code` 唯一（見 schema）。
- 同一回報單可有多筆附件（至多 5）；附件是否另有業務唯一鍵：本次不定（先不處理）。
- 同一回報單至多一筆轉原廠工單（`vendor_tickets.report_id` UNIQUE）。

## 生命週期

- 回報單：建立（`pending`，`accepter_id` 為 `NULL`，`complete_time` 為 `NULL`，`reject_quota` 為 `1`，`reject_reason` 為 `NULL`）→ 專案接單人受理（`processing`，寫入 `accepter_id`）→ 可選：派工／改派（僅變更 `accepter_id`）→ 完成（`completed`，寫入 `complete_time`）→ 可選：客戶駁回至 `processing`（條件見 [flows.md]）。第一版僅上述狀態路徑。
- 第一版不提供刪除回報單（見 [permissions.md]）。下列「隨單刪除」為日後若開放刪除時必須遵守的資料規則，非第一版 API 行為。
- 附件：隨回報單上傳與關聯。
  - 逾齡清理：保留期限見 [ADR-0002]（現行 180 天）；到期由 [dataCleanup] 執行。
  - 隨單刪除（預留）：若刪除回報單，必須一併硬刪該單附件；與 [dataCleanup] 逾齡清理分開。
- 操作紀錄（`report_logs`）：隨回報單的建立、受理、派工、結單、駁回新增；寫入時機見上方「驗證」。
- 轉原廠工單（`vendor_tickets`）：
  - 與回報單一對一；無獨立狀態機。
  - 建立前提與欄位規則見上方「驗證」；操作者見 [permissions.md]。
  - 客戶駁回後：既有工單列保留；`processing` 期間禁止新建，但可修改或刪除既有工單；再次 `completed` 時，若已有工單則僅可修改或刪除。
  - 隨單刪除（預留）：若刪除回報單，必須一併刪除對應轉原廠工單。
  - 第一版不做逾齡批次清理（不納入 [dataCleanup]）。
- 專案與使用者採停用、不硬刪；回報單、附件與轉原廠工單不因上游停用而刪除，參照維持。

## 狀態機

- 狀態集合僅 `pending`／`processing`／`completed`；語意見 [flows.md]「狀態變化」及 [`project_reports` schema][project_reports-schema]。
- 已確認轉換見 [flows.md]；本檔不另行定義。
- 轉原廠工單無自身狀態。

## 跨表一致性

- `project_id`、`equipment_id`、`user_id` 必須對應存在的專案、設備、使用者；`accepter_id` 有值時必須對應存在的使用者。
- 新建回報時 `project_id` 對應專案必須為 `active`（見 [projectManagement]）。
- 設備所屬專案必須與回報單 `project_id` 相同（schema 已述；DB FK 無法單獨強制，本模組必須檢查）。
- 執行受理時的 `accepter_id` 必須為該專案接單人（`dispatcher`）；派工／改派後的 `accepter_id` 必須為該專案之處理或備用人員（見 [projectManagement]／[permissions.md]）。
- 附件、操作紀錄、轉原廠工單的回報單參照必須存在；不允許孤立列。
- 操作紀錄的 `user_id` 必須對應存在的使用者；`create` 紀錄的 `user_id` 必須等於回報單的 `user_id`；`dispatch` 紀錄的 `user_id` 必須等於同一交易寫入後的 `accepter_id`。
- 若日後開放刪除回報單：須一併硬刪該單附件與對應工單。刪除順序：先刪 DB 列（含 `vendor_tickets` 與附件列），再刪實體檔；實體檔刪除失敗時必須可補償／重試，不得略過失敗。

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：流程與通知。
- [permissions.md]：權限。
- [`project_reports` schema][project_reports-schema]：資料表結構。
- [`report_attachments` schema][report_attachments-schema]：資料表結構。
- [`report_logs` schema][report_logs-schema]：操作紀錄結構。
- [`vendor_tickets` schema][vendor_tickets-schema]：轉原廠工單結構。
- [errorReports API Contract][api-pending]：API 介面。
- [ADR-0002]：附件保留決策。
- [dataCleanup]：逾齡清理。
- [projectManagement]：專案啟停與成員。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[permissions.md]: ./permissions.md
[project_reports-schema]: ../../schemas/project_reports.md
[report_attachments-schema]: ../../schemas/report_attachments.md
[report_logs-schema]: ../../schemas/report_logs.md
[vendor_tickets-schema]: ../../schemas/vendor_tickets.md
[api-pending]: ../../api-contracts/errorReports/README.md
[ADR-0002]: ../../decisions/ADR-0002-audit-log-attachment-retention.md
[dataCleanup]: ../dataCleanup/overview.md
[projectManagement]: ../projectManagement/overview.md
[overdue-schedule]: ../../project/architecture.md#逾時未接單排程
