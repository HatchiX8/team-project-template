# project_reports

> **文件狀態：已核准。** 2026-11-13 依工程師決策新增 `overdue_status`（逾期狀態），同日工程師核准。先前版本：2026-11-05 依工程師決策補充 `user_id` 在系統管理者測試建單時為該系統管理者，同日工程師核准。先前版本：2026-11-05 依工程師決策新增 `dispatch_desc` 欄位，並補充 `issue_reason`、`resolution_result` 不可為空字串，同日工程師核准。先前版本：2026-11-04 工程師核准新增 `issue_reason`、`resolution_result` 兩欄並補充 `content`、`internal_reply` 語意；先前已核准 `accepter_id` 語意改為目前承接者（與專案接單人 `dispatcher` 區分）。

## 用途與模組

- **用途**：問題回報單。
- **所屬模組**：回報單。
- **Prisma model**：`ProjectReport`
- **對應 Prisma 路徑**：`apps/server/prisma/models/project_reports.prisma`
- **模組 data-rules**：[`docs/modules/errorReports/data-rules.md`](../modules/errorReports/data-rules.md)

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `CHAR(36)`（Prisma：`String @id @db.Char(36)`） | 否 | 應用層產生 UUID | `PRIMARY KEY` | 回報單唯一識別碼 |
| `code` | `code` | `VARCHAR(15)`（Prisma：`String @db.VarChar(15)`） | 否 | 無 | `UNIQUE` | 單號；格式 `SR-YYYYMMDD-NNN`（日期 8 碼＋當日流水號 3 碼） |
| `status` | `status` | `ENUM('pending', 'processing', 'completed')` | 否 | `'pending'` | 無 | 回報單狀態（見下方）|
| `project_id` | `projectId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `projects.id` | 回報單所屬專案 |
| `equipment_id` | `equipmentId` | `INT`（Prisma：`Int`） | 否 | 無 | `FOREIGN KEY` → `project_equipments.id` | 回報所綁定的專案設備 |
| `user_id` | `userId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `users.id` | 回報人，即建單的登入者本人（客戶；系統管理者測試建單時為該系統管理者）；與 `create_id` 同為回報人語意 |
| `accepter_id` | `accepterId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | `NULL` | `FOREIGN KEY` → `users.id` | 目前承接者；未受理前為 `NULL`；受理時寫入執行受理的專案接單人（`dispatcher`）；派工／改派後可改為處理／備用；與專案成員 type 不同（見模組 `data-rules`／`flows`） |
| `content` | `content` | `TEXT`（Prisma：`String @db.Text`） | 否 | 無 | 無 | 回報內容，即客戶提出的問題描述；不可為空字串（應用／`data-rules`） |
| `issue_reason` | `issueReason` | `TEXT`（Prisma：`String? @db.Text`） | 是 | `NULL` | 無 | 問題原因；給客戶看的處理回覆之一，由目前承接者或系統管理者填寫；未填為 `NULL`；有值時不可為空字串，結案時必填（應用／`data-rules`） |
| `resolution_result` | `resolutionResult` | `TEXT`（Prisma：`String? @db.Text`） | 是 | `NULL` | 無 | 處理結果；給客戶看的處理回覆之一，由目前承接者或系統管理者填寫；未填為 `NULL`；有值時不可為空字串，結案時必填（應用／`data-rules`） |
| `internal_reply` | `internalReply` | `TEXT`（Prisma：`String? @db.Text`） | 是 | `NULL` | 無 | 內部回覆，即畫面上的「內部備註」；不對客戶顯示；由目前承接者填寫（見模組權限／`data-rules`） |
| `dispatch_desc` | `dispatchDesc` | `TEXT`（Prisma：`String? @db.Text`） | 是 | `NULL` | 無 | 派工說明；派工／改派時由專案接單人（`dispatcher`）或系統管理者填寫；未填為 `NULL`；空字串存為 `NULL`；改派時未提供則保留上一次的說明；不對客戶顯示（見模組 `data-rules`） |
| `message_send_count` | `messageSendCount` | `TINYINT`（Prisma：`Int @default(0) @db.TinyInt`） | 否 | `0` | 無 | 與本回報單相關之 LINE 通知於寄出成功時 +1；計入：新建、受理、逾時未接單（同一單僅一次）、完成、駁回成功（見模組 `flows`／`data-rules`）。派工之 Web 小鈴鐺不計入。第一版不設應用層次數上限，不得因本欄擋通知（無 DB CHECK） |
| `overdue_status` | `overdueStatus` | `BOOLEAN`（Prisma：`Boolean @default(false)`） | 否 | `false` | 無 | 逾期狀態；表示是否已發送逾時未接單通知。建單為 `false`；逾時未接單排程對本單發送逾時通知後改為 `true`，之後不再發送。只由該排程寫入，不提供 API 修改，也不因受理、派工、結案或駁回改寫；只表示已發送，不代表收件人已收到（見模組 `data-rules`、[逾時未接單排程](../project/architecture.md#逾時未接單排程)） |
| `is_tracked` | `isTracked` | `BOOLEAN`（Prisma：`Boolean @default(false)`） | 否 | `false` | 無 | 是否繼續追蹤轉原廠單；與建立回報單、是否建立／撰寫 `vendor_tickets` 無關。僅於 `status = completed` 後由目前承接者或系統管理者手動設定；不因建立／刪除 `vendor_tickets` 自動改寫（見模組 `data-rules`） |
| `complete_time` | `completeTime` | `DateTime?` | 是 | `NULL` | — | 完成時間；未完成為 `NULL`；狀態改為 `completed` 時寫入。客戶駁回時限自此欄起算 24 小時（另見 `reject_quota`／`reject_reason`）；駁回成功至 `processing` 時清空為 `NULL`（見模組 `data-rules`／`flows`） |
| `reject_quota` | `rejectQuota` | `TINYINT UNSIGNED`（Prisma：`Int @default(1) @db.UnsignedTinyInt`） | 否 | `1` | 非負（DB UNSIGNED） | 駁回剩餘次數；建單為 `1`；客戶自 `completed` 駁回成功時 −1；為 `0` 時不可再駁回。駁回另須非空 `reject_reason`，且在 `complete_time` 起 24 小時內（見模組 `data-rules`／`flows`） |
| `reject_reason` | `rejectReason` | `TEXT`（Prisma：`String? @db.Text`） | 是 | `NULL` | 無 | 駁回原因；未駁回為 `NULL`；客戶駁回時必填（不可空字串），並受 `reject_quota` 與 `complete_time` 起 24 小時限制。單欄存放，日後若開放複數次駁回由應用層對字串展開／累加（見模組 `data-rules`） |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別；語意為回報人（與 `user_id` 同人） |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

### `status` 列舉

| 中文 | ENUM | 說明 |
| --- | --- | --- |
| 尚未接受 | `pending` | 回報單已建立，尚未有人接手 |
| 處理中 | `processing` | 已有人接手並正在處理（含客戶自 `completed` 駁回後） |
| 已完成 | `completed` | 確認問題已解決 |

### 跨表一致性（業務規則摘要）

當 `equipment_id` 有值（本表為必填）時，對應 [`project_equipments`](./project_equipments.md) 列的 `project_id` 必須等於本列 `project_id`。DB FK 無法單獨強制此條件；完整規則見模組 `data-rules`。

`accepter_id` 有值時必須對應存在的使用者；受理資格與更新權限見模組 `permissions`／`data-rules`。

## 索引與唯一約束

| 名稱／對象 | 類型 | 欄位 | 說明 |
| --- | --- | --- | --- |
| PK | `PRIMARY KEY` | `id` | 主鍵 |
| — | `UNIQUE` | `code` | 單號唯一 |
| — | `INDEX` | `project_id` | 依專案查回報單 |
| — | `INDEX` | `equipment_id` | 依設備查回報單 |
| — | `INDEX` | `user_id` | 依回報人查回報單 |
| — | `INDEX` | `accepter_id` | 依目前承接者查回報單 |

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | 是否建立 DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 多對一 | `project_id` | [`projects.id`](./projects.md) | 是 | 回報單所屬專案 |
| 多對一 | `equipment_id` | [`project_equipments.id`](./project_equipments.md) | 是 | 回報綁定的設備 |
| 多對一 | `user_id` | [`users.id`](./users.md) | 是 | 回報人 |
| 多對一 | `accepter_id` | [`users.id`](./users.md) | 是（可空） | 目前承接者；未受理為 `NULL` |
| 一對多 | （被參照）`id` | [`report_attachments.report_id`](./report_attachments.md) | 是（定義在 `report_attachments`） | 一張回報單可有多個附件 |
| 一對一 | （被參照）`id` | [`vendor_tickets.report_id`](./vendor_tickets.md) | 是（定義在 `vendor_tickets`；`report_id` UNIQUE） | 一張回報單至多一筆原廠工單 |
| 一對多 | （被參照）`id` | [`report_logs.report_id`](./report_logs.md) | 是（定義在 `report_logs`） | 一張回報單可有多筆操作紀錄 |
| （待補） | — | 預期被 `report_message_details` 等參照 | 待定 | 對照表尚未定義；建立後回頭補齊 |

`create_id`／`update_id` 僅存 UUID 字串，不建立 FK（全表共用規則）。
