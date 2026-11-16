# project_members

> **文件狀態：已核准。** 已加入接單人類型。

## 用途與模組

- **用途**：公司專案相關人員。
- **所屬模組**：專案管理。
- **Prisma model**：`ProjectMember`
- **對應 Prisma 路徑**：`apps/server/prisma/models/project_members.prisma`
- **模組 data-rules**：[`docs/modules/projectManagement/data-rules.md`](../modules/projectManagement/data-rules.md)

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `INT`（Prisma：`Int @id @default(autoincrement())`） | 否 | `AUTO_INCREMENT` | `PRIMARY KEY` | 專案成員列唯一識別碼 |
| `project_id` | `projectId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `projects.id` | 所屬專案 |
| `user_id` | `userId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `users.id` | 成員使用者 |
| `type` | `type` | `ENUM('handler', 'backup', 'dispatcher')` | 否 | 無 | 無 | `handler`＝處理人員；`backup`＝備用人員；`dispatcher`＝接單人 |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別 |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

`type` 在 Prisma 實作時可採原生 enum 或等價對應；文件以 DB `ENUM` 為準。

每位成員在同一專案僅有一種 `type`，不新增複合類型；接單人自行處理或派工不會將其成員類型改為 `handler`。各類型皆不設人數上限、可不指派，業務規則見上方模組 data-rules。

## 索引與唯一約束

| 名稱／對象 | 類型 | 欄位 | 說明 |
| --- | --- | --- | --- |
| PK | `PRIMARY KEY` | `id` | 主鍵（自增） |
| — | `UNIQUE` | `(project_id, user_id)` | 同一專案同一使用者至多一列（故同一專案不可同時具備多個 `type`） |
| — | `INDEX` | `project_id` | 依專案查詢成員 |
| — | `INDEX` | `user_id` | 依使用者查詢所屬專案成員列 |

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | 是否建立 DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 多對一 | `project_id` | [`projects.id`](./projects.md) | 是 | 成員所屬專案 |
| 多對一 | `user_id` | [`users.id`](./users.md) | 是 | 成員對應的使用者（處理／備用／接單類型由 `type` 區分） |

`create_id`／`update_id` 僅存 UUID 字串，**不建立 FK**（全表共用規則）。
