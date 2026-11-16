# companies

> **文件狀態：已核准。** 2026-11-06 依最新版專案管理工作包修訂。

## 用途與模組

- **用途**：公司基本資料。
- **所屬模組**：維護（orgMaintenance）。
- **Prisma model**：`Company`
- **對應 Prisma 路徑**：`apps/server/prisma/models/companies.prisma`
- **模組 data-rules**：[`docs/modules/orgMaintenance/data-rules.md`](../modules/orgMaintenance/data-rules.md)

## 欄位

| DB 欄位        | Prisma 欄位   | 型別                                                                   | 可空 | 預設              | 約束          | 語意                                                                                               |
| -------------- | ------------- | ---------------------------------------------------------------------- | ---- | ----------------- | ------------- | -------------------------------------------------------------------------------------------------- |
| `id`           | `id`          | `CHAR(36)`（Prisma：`String @id @db.Char(36)`）                        | 否   | 應用層產生 UUID   | `PRIMARY KEY` | 公司唯一識別碼                                                                                     |
| `name`         | `name`        | `VARCHAR(100)`（Prisma：`String @db.VarChar(100)`）                    | 否   | 無                | `UNIQUE`      | 公司名稱                                                                                           |
| `display_name` | `displayName` | `VARCHAR(20)`（Prisma：`String @map("display_name") @db.VarChar(20)`） | 否   | 無                | 無            | 公司顯示名稱；可重複，供前端與人員姓名組合顯示                                                     |
| `code`         | `code`        | `VARCHAR(50)`（Prisma：`String @db.VarChar(50)`）                      | 否   | 無                | `UNIQUE`      | 公司代碼（非綁定憑證）                                                                             |
| `last_project_sequence` | `lastProjectSequence` | `BIGINT`（Prisma：`BigInt @map("last_project_sequence")`） | 否 | 從未發號者為 `0`；既有公司須盤點回填 | 非負整數 | 各公司最後成功發出的專案流水號；只由後端發號流程維護 |
| `binding_key`  | `bindingKey`  | `VARCHAR(50)`（Prisma：`String? @db.VarChar(50)`）                     | 是   | `NULL`            | `UNIQUE`      | 公司綁定憑證；客戶與內部人員輸入後綁定該公司                                                       |
| `status`       | `status`      | `ENUM('pending', 'disabled', 'active')`                                | 否   | `'pending'`       | 無            | 公司狀態；建立時為 `pending`（待啟用），啟用後為 `active`；僅 `active` 可供帳號綁定（見 lineAuth） |
| `create_id`    | `createId`    | `CHAR(36)`（Prisma：`String @db.Char(36)`）                            | 否   | 無                | 無 FK         | 建立者識別                                                                                         |
| `create_time`  | `createTime`  | `DateTime`                                                             | 否   | `@default(now())` | —             | 建立時間                                                                                           |
| `update_id`    | `updateId`    | `CHAR(36)`（Prisma：`String? @db.Char(36)`）                           | 是   | 無                | 無 FK         | 最後更新者識別                                                                                     |
| `update_time`  | `updateTime`  | `DateTime?`                                                            | 是   | 無                | —             | 最後更新時間                                                                                       |

基礎四欄完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；本表不另訂衝突規則。

`status` 在 Prisma 實作時可採原生 enum 或等價對應；文件以 DB `ENUM` 為準。公司狀態含 `pending`（建立後待啟用），與 [`users.status`](./users.md) 不同；狀態轉換見 [orgMaintenance 流程](../modules/orgMaintenance/flows.md)。內部公司由種子資料直接建立為 `active`。

`binding_key` 與 `code` 語意分離：`code` 僅公司代碼；客戶與內部人員的 LINE 綁定都使用 `binding_key`，不另設內部代碼（見 lineAuth／bindingCredentials）。

`binding_key` 於建立公司（含內部公司種子資料）時自動產生並寫入；第一版建立後不變。欄位保持可空，供第二階段撤銷使用（見 [bindingCredentials 資料規則](../modules/bindingCredentials/data-rules.md)）。

`binding_key` 欄位定序為 `utf8mb4_bin`，查詢與 UNIQUE 限制都區分大小寫；這是[資料表統一定序][database-collation]的例外，定序由 Migration SQL 設定。本表其他文字欄位沿用統一定序。

### 專案發號進度

- 發號進度保存於既有 `companies.last_project_sequence`，不新增發號資料表；它不是專案狀態、完成比例或時程。
- 只由後端發號流程維護，不提供 API 手動修改，也不加入公司候選回應；業務代碼格式與發號時機見 [專案管理資料規則][project-numbering]。
- 建立專案或實際變更公司時，在同一 DB 交易內檢查最新限制、原子遞增目標公司的進度、產生代碼並寫入專案；依公司稽核規範更新 `updateId`／`updateTime`，失敗整筆回滾。不得因並行操作發出重複號碼。
- 移出公司的進度不減，成功使用的號碼不回收；同公司同值更新不取號，也不更新資料或稽核。
- 從未發號的公司初始進度為 `0`。既有公司必須逐環境盤點後回填，包含已移出公司的歷史號碼；資料不足時不得直接歸零，或只取目前專案代碼的最大流水號。
- 本文件不代表各環境已完成盤點、回填或 Migration。先核准 schema 文件，再由 Developer 同步 Prisma、設計及執行 Migration 與初始化；盤點結果與資料不足的處理仍須依實際環境確認。前述 2026-11-04 公司無資料的記錄不取代本次逐環境盤點。

### 公司顯示名稱

- `name` 與 `display_name` 分別保存公司名稱與顯示用名稱；顯示名稱的輸入驗證、維護畫面與修改權限見 [orgMaintenance 資料規則][company-data-rules]。
- 客戶公司與內部公司使用相同欄位；內部公司種子資料也須提供顯示名稱，不另設內部人員專用欄位。
- 人員原始姓名保存在 `users.name`，不將公司前綴寫入姓名，也不另存組合後的名稱。登入模組以公司顯示名稱與原始姓名簽發 access JWT，組合與更新行為見 [lineAuth 名稱資料規則][name-display-rules]。
- 依工程師 2026-11-04 確認，目前公司資料表尚無資料，本次不安排既有公司補值。這項確認不代表已執行 Migration 或檢查資料庫。

### 內部公司辨識

- 「內部公司」為怡良電機本身；其他公司皆為客戶公司。
- 內部公司由種子資料預建，全系統只有一間。
- 2026-10-22 工程師確認採固定公司 UUID：種子資料使用該 UUID 建立內部公司，程式以集中維護的識別設定比對 `companies.id`，不新增公司類型欄位。
- API 不接受、也不可修改內部公司識別設定；透過 API 建立的公司一律是客戶公司（見 [orgMaintenance 資料規則](../modules/orgMaintenance/data-rules.md)）。
- lineAuth 綁定時依此固定 UUID 辨識公司類型，決定預設角色與重新綁定的角色重設。
- 固定 UUID 為 `786fcf4c-f659-4318-b242-62a7b3f65618`，所有環境相同，建立後不可更改。
- 集中設定：`apps/server/src/config/internal-company.ts` 的常數 `INTERNAL_COMPANY_ID`。種子資料與所有需要辨識內部公司的程式都必須引用這個常數，不得另寫一份。
- 透過 API 建立的公司仍由應用層產生 UUID；固定值只適用內部公司。
- 業務使用方式見 [orgMaintenance 內部公司辨識][internal-company-decision]。

### 內部公司種子資料

| 欄位          | 值                                                                                                   |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| `id`          | `INTERNAL_COMPANY_ID`                                                                                |
| `name`        | `怡良電機`                                                                                           |
| `display_name` | `怡良`                                                                                              |
| `code`        | `YILIANG`                                                                                            |
| `status`      | `active`                                                                                             |
| `binding_key` | 每個環境執行種子資料時各自產生，不寫進版控；格式見 [bindingCredentials 資料規則][binding-key-format] |
| `create_id`   | 系統常數 `SYSTEM_ACTOR_ID`                                                                           |

執行方式、重複執行的規則與存在性檢查，見[初始資料操作手冊][initial-data-runbook]。

## 索引與唯一約束

| 名稱／對象 | 類型          | 欄位          | 說明                                                 |
| ---------- | ------------- | ------------- | ---------------------------------------------------- |
| PK         | `PRIMARY KEY` | `id`          | 主鍵                                                 |
| —          | `UNIQUE`      | `name`        | 公司名稱唯一                                         |
| —          | `UNIQUE`      | `code`        | 公司代碼唯一                                         |
| —          | `UNIQUE`      | `binding_key` | 公司綁定憑證唯一（可空；多筆 `NULL` 依引擎規則允許） |

目前不另建非唯一索引。

## 關聯（FK／參照）

| 方向   | 本表欄位       | 對照表／欄位                           | 是否建立 DB FK          | 說明                   |
| ------ | -------------- | -------------------------------------- | ----------------------- | ---------------------- |
| 一對多 | （被參照）`id` | [`users.company_id`](./users.md)       | 是（定義在 `users`）    | 一間公司可有多位使用者 |
| 一對多 | （被參照）`id` | [`projects.company_id`](./projects.md) | 是（定義在 `projects`） | 一間公司可有多個專案   |

`create_id`／`update_id` 僅存 UUID 字串，**不建立 FK**（全表共用規則）。

## 初始 Migration 前的模型差異

2026-10-22 初次盤點時，[Company model] 的 `CompanyStatus` 只有 `disabled`／`active`，`status` 預設 `active`；當時的文件草稿定義為 `pending`／`disabled`／`active`，預設 `pending`。此段保留原始落差的歷史，不表示目前仍存在該差異。

工程師核准本文件後，Developer 已新增 `CompanyStatus.pending` 並將 `status` 預設值改為 `pending`；原差異已解除。當次 `prisma validate`、Server 型別檢查與修改檔案的差異檢查通過，未產生或套用 Migration，也未重新產生 Prisma Client；後續須另依 Migration 流程納入結構變更。

`binding_key` 建立時自動產生屬於應用程式／種子資料寫入行為，目前 model 沒有 DB 預設值，不應只因 Migration 建表成功就宣稱此功能已完成。

## 關聯文件

- [Company model]：目前實作對照；不作為未決業務規則的核准依據。
- [orgMaintenance 內部公司辨識][internal-company-decision]：固定 UUID 的業務使用方式。
- [bindingCredentials 資料規則][binding-key-format]：`binding_key` 格式與產生方式。
- [初始資料操作手冊][initial-data-runbook]：種子資料的執行方式與第一位系統管理員。
- [orgMaintenance 資料規則][company-data-rules]：公司顯示名稱驗證與維護畫面。
- [lineAuth 名稱資料規則][name-display-rules]：JWT 名稱來源與前端顯示方式。

[Company model]: ../../apps/server/prisma/models/companies.prisma
[internal-company-decision]: ../modules/orgMaintenance/data-rules.md#內部公司辨識
[company-data-rules]: ../modules/orgMaintenance/data-rules.md
[name-display-rules]: ../modules/lineAuth/data-rules.md#名稱資料與前端顯示
[binding-key-format]: ../modules/bindingCredentials/data-rules.md#binding_key-格式與產生方式
[initial-data-runbook]: ../runbooks/initial-data.md
[database-collation]: ../../apps/server/docs/database.md#資料表字元集與定序

[project-numbering]: ../modules/projectManagement/data-rules.md#專案發號
