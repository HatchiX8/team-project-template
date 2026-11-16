# users

> **文件狀態：已核准。** `accepter_id` 關聯說明已改為目前承接者；`company_id`、`role_id` 語意依 2026-10-20 orgMaintenance 核對決策調整。

## 用途與模組

- **用途**：系統使用者／人員。
- **所屬模組**：LINE 身分驗證（lineAuth）。
- **Prisma model**：`User`
- **對應 Prisma 路徑**：`apps/server/prisma/models/users.prisma`
- **模組 data-rules**：[`docs/modules/lineAuth/data-rules.md`](../modules/lineAuth/data-rules.md)

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `CHAR(36)`（Prisma：`String @id @db.Char(36)`） | 否 | 應用層產生 UUID | `PRIMARY KEY` | 使用者唯一識別碼 |
| `line_user_id` | `lineUserId` | `VARCHAR(64)`（Prisma：`String @db.VarChar(64)`） | 否 | 無 | `UNIQUE` | LINE 提供的使用者唯一識別碼 |
| `company_id` | `companyId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | `NULL` | `FOREIGN KEY` → `companies.id`（可空） | 使用者所屬公司；`NULL` 表示須重新綁定（第一階段僅由系統管理員在 orgMaintenance 清空；見 [lineAuth 資料規則](../modules/lineAuth/data-rules.md)） |
| `name` | `name` | `VARCHAR(100)`（Prisma：`String @db.VarChar(100)`） | 否 | 無 | 無 | 使用者名稱 |
| `status` | `status` | `ENUM('disabled', 'active')` | 否 | `'active'` | 無 | 使用者帳號狀態；由 [lineAuth] 首次綁定寫入 `'active'`，其後停用／再啟用見 [orgMaintenance](../modules/orgMaintenance/overview.md) |
| `role_id` | `roleId` | `VARCHAR(30)`（Prisma：`String @db.VarChar(30)`） | 否 | 無 | `FOREIGN KEY` → `roles.id` | 使用者所屬角色；綁定時由 lineAuth 依公司類型寫入或重設（內部公司預設 `handler`，客戶公司 `user`），其後維運見 [orgMaintenance](../modules/orgMaintenance/overview.md) |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別 |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

`status` 在 Prisma 實作時可採原生 enum 或等價對應；文件以 DB `ENUM` 為準。

`company_id` 可空：綁定成功時寫入對應公司。第一階段（第一版）唯一會變成 `NULL` 的情況，是系統管理員在 [orgMaintenance](../modules/orgMaintenance/overview.md) 清空、要求本人重新綁定；orgMaintenance 不能把 `company_id` 改成其他公司。bindingCredentials 第一階段不提供輪替或撤銷（Key 建立後不變），不影響此欄位；第二階段輪替或撤銷時才由後端依受影響公司 ID 將該公司使用者的 `company_id` 設為 `NULL`，使用者須重新進入綁定流程（見 [ADR-0003](../decisions/ADR-0003-binding-key-refresh-180-days.md)）。

## 索引與唯一約束

| 名稱／對象 | 類型 | 欄位 | 說明 |
| --- | --- | --- | --- |
| PK | `PRIMARY KEY` | `id` | 主鍵 |
| — | `UNIQUE` | `line_user_id` | LINE 使用者識別唯一 |
| — | `INDEX` | `company_id` | 依公司查詢使用者 |
| — | `INDEX` | `role_id` | 依角色查詢使用者 |

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | 是否建立 DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 多對一 | `company_id` | [`companies.id`](./companies.md) | 是（欄位可空） | 使用者所屬公司；`NULL` 時無公司歸屬；對照表見該檔「關聯」 |
| 多對一 | `role_id` | [`roles.id`](./roles.md) | 是 | 使用者所屬角色 |
| 一對多 | （被參照）`id` | [`projects.manager_user_id`](./projects.md) | 是（定義在 `projects`） | 一位使用者可擔任多個專案的負責人；業務上應為 `role_id = 'manager'` |
| 一對多 | （被參照）`id` | [`project_members.user_id`](./project_members.md) | 是（定義在 `project_members`） | 一位使用者可加入多個專案成員列 |
| 一對多 | （被參照）`id` | [`project_reports.user_id`](./project_reports.md) | 是（定義在 `project_reports`） | 一位使用者可作為多張回報單的回報人 |
| 一對多 | （被參照）`id` | [`project_reports.accepter_id`](./project_reports.md) | 是（定義在 `project_reports`；可空） | 一位使用者可作為多張回報單的目前承接者 |
| 一對多 | （被參照）`id` | [`login_records.user_id`](./login_records.md) | 是（定義在 `login_records`） | 一位使用者可有多筆登入紀錄 |
| 一對多 | （被參照）`id` | [`api_request_records.user_id`](./api_request_records.md) | 否（定義在 `api_request_records`；僅邏輯參照） | 一位使用者可出現在多筆 API 超限聚合紀錄；不建 FK，見該表文件 |
| 一對多 | （被參照）`id` | [`refresh_tokens.user_id`](./refresh_tokens.md) | 是（定義在 `refresh_tokens`） | 一位使用者可有多筆 refresh token 列 |

`create_id`／`update_id` 僅存 UUID 字串，**不建立 FK**（全表共用規則）。
