# report_logs

> **文件狀態：已核准。** 2026-11-05 依工程師決策新增 `type = create`（建立回報單），供時間軸呈現建立事件，同日工程師核准。先前版本已核准。

## 用途與模組

- **用途**：回報單操作紀錄；回報單建立，以及每次被執行受理、派工、結單或駁回時新增一筆，供詳情頁的處理紀錄時間軸使用。
- **所屬模組**：回報單（errorReports）。
- **Prisma model**：`ReportLog`
- **對應 Prisma 路徑**：`apps/server/prisma/models/report_logs.prisma`
- **模組 data-rules**：[`docs/modules/errorReports/data-rules.md`](../modules/errorReports/data-rules.md)

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `INT`（Prisma：`Int @id @default(autoincrement())`） | 否 | `AUTO_INCREMENT` | `PRIMARY KEY` | 紀錄列唯一識別碼 |
| `report_id` | `reportId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `project_reports.id` | 所屬回報單 |
| `type` | `type` | `ENUM('create', 'accept', 'dispatch', 'complete', 'reject')` | 否 | 無 | 無 | 操作類型（見下方） |
| `user_id` | `userId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `users.id` | 該紀錄的對象使用者；`create` 為回報人，`dispatch` 為被指派者，其餘類型為執行該動作的使用者（見下方） |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別；即實際執行該動作的使用者 |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間；即該動作的發生時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

### `type` 列舉

| 中文 | ENUM | 說明 | `user_id` 記錄 |
| --- | --- | --- | --- |
| 建立 | `create` | 建立回報單（含系統管理者測試建單） | 建單者本人（即 `project_reports.user_id`） |
| 接單 | `accept` | 專案接單人受理回報單（`pending`→`processing`） | 受理的專案接單人 |
| 指派 | `dispatch` | 派工或改派目前承接者 | 被指派者（派工後的 `accepter_id`） |
| 結單 | `complete` | 回報單設為 `completed` | 結案者 |
| 駁回 | `reject` | 客戶駁回已完成的回報單（`completed`→`processing`） | 駁回的回報人 |

執行派工的使用者記錄於 `create_id`；`create` 紀錄的 `create_id` 與 `user_id` 同為建單者本人。

日後回報單新增其他操作時，依需要擴充本列舉。

## 索引與唯一約束

| 名稱／對象 | 類型 | 欄位 | 說明 |
| --- | --- | --- | --- |
| PK | `PRIMARY KEY` | `id` | 主鍵（自增） |
| — | `INDEX` | `report_id` | 依回報單查操作紀錄 |

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | 是否建立 DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 多對一 | `report_id` | [`project_reports.id`](./project_reports.md) | 是 | 紀錄所屬回報單 |
| 多對一 | `user_id` | [`users.id`](./users.md) | 是 | 紀錄的對象使用者 |

`create_id`／`update_id` 僅存 UUID 字串，不建立 FK（全表共用規則）。
