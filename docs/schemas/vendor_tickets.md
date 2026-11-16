# vendor_tickets

> **文件狀態：已核准。** `complete_time` 操作者用語已改為目前承接者。

## 用途與模組

- **用途**：原廠／廠商工單（對應專案回報單的轉原廠紀錄）。
- **所屬模組**：回報單（errorReports）。
- **Prisma model**：`VendorTicket`
- **對應 Prisma 路徑**：`apps/server/prisma/models/vendor_tickets.prisma`
- **模組 data-rules**：[`docs/modules/errorReports/data-rules.md`](../modules/errorReports/data-rules.md)

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `INT`（Prisma：`Int @id @default(autoincrement())`） | 否 | `AUTO_INCREMENT` | `PRIMARY KEY` | 工單列唯一識別碼 |
| `report_id` | `reportId` | `CHAR(36)`（Prisma：`String @unique @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `project_reports.id`；`UNIQUE`（與回報單一對一） | 所屬專案回報單；一單至多一筆工單 |
| `content` | `content` | `TEXT`（Prisma：`String @db.Text`） | 否 | 無 | 無 | 工單內容 |
| `complete_time` | `completeTime` | `DateTime?` | 是 | `NULL` | — | 完成時間；由目前承接者或系統管理者手動填寫或清空；與母單狀態無自動連動（見模組 `data-rules`） |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別 |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

## 索引與唯一約束

| 名稱／對象 | 類型 | 欄位 | 說明 |
| --- | --- | --- | --- |
| PK | `PRIMARY KEY` | `id` | 主鍵（自增） |
| — | `UNIQUE` | `report_id` | 與回報單一對一（一單至多一筆工單） |

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | 是否建立 DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 一對一 | `report_id` | [`project_reports.id`](./project_reports.md) | 是 | 工單所屬專案回報單（母）；本表為子 |

`create_id`／`update_id` 僅存 UUID 字串，不建立 FK（全表共用規則）。
