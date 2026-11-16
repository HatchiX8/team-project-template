# report_attachments

> **文件狀態：已核准。**

## 用途與模組

- **用途**：回報單附件。
- **所屬模組**：回報單。
- **Prisma model**：`ReportAttachment`
- **對應 Prisma 路徑**：`apps/server/prisma/models/report_attachments.prisma`
- **模組 data-rules**：[`docs/modules/errorReports/data-rules.md`](../modules/errorReports/data-rules.md)

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `INT`（Prisma：`Int @id @default(autoincrement())`） | 否 | `AUTO_INCREMENT` | `PRIMARY KEY` | 附件列唯一識別碼 |
| `report_id` | `reportId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `project_reports.id` | 所屬回報單 |
| `original_name` | `originalName` | `VARCHAR(255)`（Prisma：`String @db.VarChar(255)`） | 否 | 無 | 無 | 上傳時的原始檔名 |
| `stored_name` | `storedName` | `VARCHAR(255)`（Prisma：`String @db.VarChar(255)`） | 否 | 無 | 無 | multer 更名後的檔名 |
| `path` | `path` | `VARCHAR(500)`（Prisma：`String @db.VarChar(500)`） | 否 | 無 | 無 | multer 處理後的存放路徑（一單一個附件資料夾） |
| `mime_type` | `mimeType` | `VARCHAR(100)`（Prisma：`String @db.VarChar(100)`） | 否 | 無 | 無 | MIME 類型 |
| `size_bytes` | `sizeBytes` | `BIGINT`（Prisma：`BigInt`） | 否 | 無 | 無 | 檔案大小（位元組） |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別 |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

## 索引與唯一約束

| 名稱／對象 | 類型 | 欄位 | 說明 |
| --- | --- | --- | --- |
| PK | `PRIMARY KEY` | `id` | 主鍵（自增） |
| — | `INDEX` | `report_id` | 依回報單查附件 |

`path`、`stored_name`、`original_name` 不做唯一約束。

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | 是否建立 DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 多對一 | `report_id` | [`project_reports.id`](./project_reports.md) | 是 | 附件所屬回報單 |

`create_id`／`update_id` 僅存 UUID 字串，**不建立 FK**（全表共用規則）。
