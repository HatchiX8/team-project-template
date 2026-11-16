# projects

> **文件狀態：已核准。**

## 用途與模組

- **用途**：公司專案。
- **所屬模組**：專案管理。
- **Prisma model**：`Project`
- **對應 Prisma 路徑**：`apps/server/prisma/models/projects.prisma`
- **模組 data-rules**：[`docs/modules/projectManagement/data-rules.md`](../modules/projectManagement/data-rules.md)

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `CHAR(36)`（Prisma：`String @id @db.Char(36)`） | 否 | 應用層產生 UUID | `PRIMARY KEY` | 專案唯一識別碼 |
| `name` | `name` | `VARCHAR(100)`（Prisma：`String @db.VarChar(100)`） | 否 | 無 | 無 | 專案名稱（不強制唯一） |
| `code` | `code` | `VARCHAR(50)`（Prisma：`String @db.VarChar(50)`） | 否 | 無 | `UNIQUE` | 專案代碼；全系統唯一；產生格式為所屬公司 `code`＋流水號（見模組 `data-rules`） |
| `company_id` | `companyId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `companies.id` | 所屬公司 |
| `manager_user_id` | `managerUserId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | `FOREIGN KEY` → `users.id` | 專案負責人；須為 `role_id = 'manager'` 的使用者（應用／`data-rules`） |
| `status` | `status` | `ENUM('disabled', 'active')` | 否 | `'active'` | 無 | 專案啟用狀態；僅 `active` 可新建回報（見 errorReports／projectManagement） |
| `description` | `description` | `TEXT`（Prisma：`String? @db.Text`） | 是 | `NULL` | 無 | 專案描述 |
| `start_date` | `startDate` | `DATE`（Prisma：`DateTime @db.Date`） | 否 | 無 | 無 | 專案開始日期 |
| `end_date` | `endDate` | `DATE`（Prisma：`DateTime? @db.Date`） | 是 | `NULL` | 無 | 專案結束日期 |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別 |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

`status` 在 Prisma 實作時可採原生 enum 或等價對應；文件以 DB `ENUM` 為準。與 [`project_reports.status`](./project_reports.md) 不同，專案狀態僅啟用／停用，不含 `pending`／`processing`／`completed`；時程以 `start_date`／`end_date` 表達。

### `status` 列舉

| 中文 | ENUM | 說明 |
| --- | --- | --- |
| 啟用 | `active` | 可新建回報；可新增設備／成員 |
| 停用 | `disabled` | 禁止新建回報；禁止新增設備／成員；既有資料保留，既有設備／成員列可維護（見模組） |

## 索引與唯一約束

| 名稱／對象 | 類型 | 欄位 | 說明 |
| --- | --- | --- | --- |
| PK | `PRIMARY KEY` | `id` | 主鍵 |
| — | `UNIQUE` | `code` | 專案代碼全系統唯一 |
| — | `INDEX` | `company_id` | 依公司查詢專案 |
| — | `INDEX` | `manager_user_id` | 依負責人查詢專案 |

`name` 不做唯一約束。

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | 是否建立 DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 多對一 | `company_id` | [`companies.id`](./companies.md) | 是 | 專案所屬公司 |
| 多對一 | `manager_user_id` | [`users.id`](./users.md) | 是 | 專案負責人；業務上須為 `role_id = 'manager'`（見 [`roles`](./roles.md)） |
| 一對多 | （被參照）`id` | [`project_members.project_id`](./project_members.md) | 是（定義在 `project_members`） | 一個專案可有多位成員 |
| 一對多 | （被參照）`id` | [`project_equipments.project_id`](./project_equipments.md) | 是（定義在 `project_equipments`） | 一個專案可有多筆設備 |
| 一對多 | （被參照）`id` | [`project_reports.project_id`](./project_reports.md) | 是（定義在 `project_reports`） | 一個專案可有多張回報單 |

`create_id`／`update_id` 僅存 UUID 字串，**不建立 FK**（全表共用規則）。
