# roles

> **文件狀態：已核准。**

## 用途與模組

- **用途**：角色與權限定義。
- **所屬模組**：LINE 身分驗證（lineAuth）。
- **Prisma model**：`Role`
- **對應 Prisma 路徑**：`apps/server/prisma/models/roles.prisma`
- **模組 data-rules**：[`docs/modules/lineAuth/data-rules.md`](../modules/lineAuth/data-rules.md)

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `VARCHAR(30)`（Prisma：`String @id @db.VarChar(30)`） | 否 | 無 | `PRIMARY KEY` | 角色唯一識別碼 |
| `name` | `name` | `VARCHAR(50)`（Prisma：`String @db.VarChar(50)`） | 否 | 無 | `UNIQUE` | 角色名稱 |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別 |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

## 既有角色資料（參考列）

本表目前預期至少包含下列五筆；`id` 為穩定業務鍵，`name` 為顯示用中文名稱。種子／維護細節屬模組 `data-rules`（待補），此處僅記載 schema 對齊用的資料內容。

| `id` | `name`（中文） |
| --- | --- |
| `user` | 使用者 |
| `handler` | 處理人員 |
| `manager` | 負責人 |
| `analyst` | 分析者 |
| `admin` | 系統管理人 |

## 索引與唯一約束

| 名稱／對象 | 類型 | 欄位 | 說明 |
| --- | --- | --- | --- |
| PK | `PRIMARY KEY` | `id` | 主鍵 |
| — | `UNIQUE` | `name` | 角色名稱唯一 |

目前不另建非唯一索引。

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | 是否建立 DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 一對多 | （被參照）`id` | [`users.role_id`](./users.md) | 是（定義在 `users`） | 一個角色可對應多位使用者 |
| （業務參照） | `id = 'manager'` | [`projects.manager_user_id`](./projects.md) | 否（非直接 FK） | 專案負責人欄位指向 `users`，業務上該使用者的 `role_id` 必須為 `manager` |

`create_id`／`update_id` 僅存 UUID 字串，**不建立 FK**（全表共用規則）。
