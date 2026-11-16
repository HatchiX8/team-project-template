# refresh_tokens

> **文件狀態：已核准。**

## 用途與模組

- **用途**：存放長期 refresh JWT 的伺服器端底帳（供換發短期 access、撤銷續登）。
- **所屬模組**：LINE 身分驗證（lineAuth）。
- **Prisma model**：`RefreshToken`
- **對應 Prisma 路徑**：`apps/server/prisma/models/refresh_tokens.prisma`
- **模組 data-rules**：[`docs/modules/lineAuth/data-rules.md`](../modules/lineAuth/data-rules.md)

## 欄位

| DB 欄位         | Prisma 欄位    | 型別                                                       | 可空 | 預設              | 約束                       | 語意                                                                                                         |
| --------------- | -------------- | ---------------------------------------------------------- | ---- | ----------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `id`            | `id`           | `BIGINT`（Prisma：`BigInt @id @default(autoincrement())`） | 否   | `AUTO_INCREMENT`  | `PRIMARY KEY`              | 列唯一識別碼                                                                                                 |
| `user_id`       | `userId`       | `CHAR(36)`（Prisma：`String @db.Char(36)`）                | 否   | 無                | `FOREIGN KEY` → `users.id` | 所屬使用者                                                                                                   |
| `refresh_token` | `refreshToken` | `VARCHAR(255)`（Prisma：`String @db.VarChar(255)`）        | 否   | 無                | `UNIQUE`                   | refresh 憑證在 DB 的存放值；業務上存 **hash**（cookie 仍放完整 JWT），見模組 data-rules                      |
| `expires_at`    | `expiresAt`    | `DateTime`                                                 | 否   | 無                | 無                         | 過期時間；登入成功時設為當下起算 3 天                                                                        |
| `revoked_at`    | `revokedAt`    | `DateTime?`                                                | 是   | `NULL`            | 無                         | 撤銷時間；`NULL`＝仍有效；非空＝已撤銷（停用／改角色／解除公司綁定／重新綁定／登出時寫入；登入不撤銷其他列） |
| `create_id`     | `createId`     | `CHAR(36)`（Prisma：`String @db.Char(36)`）                | 否   | 無                | 無 FK                      | 建立者識別                                                                                                   |
| `create_time`   | `createTime`   | `DateTime`                                                 | 否   | `@default(now())` | —                          | 建立時間                                                                                                     |
| `update_id`     | `updateId`     | `CHAR(36)`（Prisma：`String? @db.Char(36)`）               | 是   | 無                | 無 FK                      | 最後更新者識別                                                                                               |
| `update_time`   | `updateTime`   | `DateTime?`                                                | 是   | 無                | —                          | 最後更新時間                                                                                                 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

有效 refresh：`revoked_at` 為 `NULL` 且 `expires_at` 大於當下。

## 索引與唯一約束

| 名稱／對象 | 類型          | 欄位            | 說明                     |
| ---------- | ------------- | --------------- | ------------------------ |
| PK         | `PRIMARY KEY` | `id`            | 主鍵（自增）             |
| —          | `UNIQUE`      | `refresh_token` | 依 hash 等值查詢／防重複 |
| —          | `INDEX`       | `user_id`       | 依使用者撤銷或查詢       |

## 關聯（FK／參照）

| 方向   | 本表欄位  | 對照表／欄位             | 是否建立 DB FK | 說明                                                                                        |
| ------ | --------- | ------------------------ | -------------- | ------------------------------------------------------------------------------------------- |
| 多對一 | `user_id` | [`users.id`](./users.md) | 是             | 一位使用者可有多筆 refresh 列，可同時有多筆有效列（多台裝置同時登入）；歷史／撤銷後列可保留 |

`create_id`／`update_id` 僅存 UUID 字串，**不建立 FK**（全表共用規則）。
