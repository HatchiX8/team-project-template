# login_records

> **文件狀態：已核准。** 

## 用途與模組

- **用途**：登入紀錄（成功與失敗皆記錄）。
- **所屬模組**：存取紀錄模組（accessRecords）。
- **Prisma model**：`LoginRecord`
- **對應 Prisma 路徑**：`apps/server/prisma/models/login_records.prisma`
- **模組 data-rules**：[`docs/modules/accessRecords/data-rules.md`](../modules/accessRecords/data-rules.md)

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `BIGINT`（Prisma：`BigInt @id @default(autoincrement())`） | 否 | `AUTO_INCREMENT` | `PRIMARY KEY` | 登入紀錄列唯一識別碼 |
| `user_id` | `userId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | `NULL` | `FOREIGN KEY` → `users.id` | 登入嘗試對應的使用者；憑證無效等無法對到人時不填 |
| `status` | `status` | `ENUM('success', 'failed')` | 否 | 無 | 無 | `success`＝成功；`failed`＝失敗 |
| `fail_reason` | `failReason` | `VARCHAR(255)`（Prisma：`String? @db.VarChar(255)`） | 是 | `NULL` | 無 | 失敗時必填，格式固定為 `錯誤代碼：文字簡述`（見模組 data-rules）；成功時不填 |
| `ip` | `ip` | `VARCHAR(45)`（Prisma：`String? @db.VarChar(45)`） | 是 | `NULL` | 無 | 來源 IP（相容 IPv6 文字） |
| `user_agent` | `userAgent` | `VARCHAR(500)`（Prisma：`String? @db.VarChar(500)`） | 是 | `NULL` | 無 | HTTP User-Agent；稽核用客戶端描述，非帳號識別 |
| `logged_in_at` | `loggedInAt` | `DateTime` | 否 | 無 | 無 | 登入嘗試的業務時間（異於列寫入稽核的 `create_time`） |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別 |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

### `status` 列舉

| 中文 | ENUM | 說明 |
| --- | --- | --- |
| 成功 | `success` | 登入成功 |
| 失敗 | `failed` | 登入失敗 |

`status` 在 Prisma 實作時可採原生 enum 或等價對應；文件以 DB `ENUM` 為準。

## 索引與唯一約束

| 名稱／對象 | 類型 | 欄位 | 說明 |
| --- | --- | --- | --- |
| PK | `PRIMARY KEY` | `id` | 主鍵（自增） |
| — | `INDEX` | `user_id` | 依使用者查登入紀錄 |
| — | `INDEX` | `logged_in_at` | 依時間查／清理登入紀錄 |

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | 是否建立 DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 多對一 | `user_id` | [`users.id`](./users.md) | 是 | 可選關聯；使用者硬刪除後本表將 `user_id` 設為 `NULL`（可與 `ON DELETE SET NULL` 對齊）。API 超限表採不同策略（保留字串、不建 FK），見 [`api_request_records`](./api_request_records.md) |

`create_id`／`update_id` 僅存 UUID 字串，不建立 FK（全表共用規則）。

失敗原因格式以 [accessRecords data-rules](../modules/accessRecords/data-rules.md) 為準，本表不另訂較鬆規則。

## 關聯文件

- [accessRecords — data-rules](../modules/accessRecords/data-rules.md)
- [後端 Log 規範](../../apps/server/docs/logging.md)（執行期檔案 Log；與本表分工）
