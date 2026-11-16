# 後端 Migration 規範

> 說明何時必須建立 Prisma Migration、禁止事項與最短建立流程。
>
> **文件狀態：已核准。**

## 用途與常用做法

Migration 是記錄資料庫結構變更的檔案，讓變更能一起提交、檢查與套用。會改到 MySQL 資料表、欄位或約束時，依下方流程產生 Migration。欄位與命名慣例見 [資料庫規範]，個別表定義見 [資料表 Schema 說明]。非開發環境的套用、驗證與回退見 [Migration Runbook]。

## 長期原則

- 會影響 MySQL 資料表、欄位或資料庫端約束的異動，必須以 Prisma Migration 寫入版控。
- 這類異動可以分成多個 commit。推到遠端之前，本次有異動的表文件、資料模型與對應 Migration 必須齊備。
- Migration 只存在於作者本機、尚未推送、尚未合併，且尚未被其他環境套用時，可以刪除該目錄並在開發庫重作。已推送、已被其他環境套用或已合併的，禁止改寫歷史檔，必須以新的 Migration 處理。

## 專案設定與約定

### 哪些變更需要 Migration

需要 Migration 的變更包含：

- 表／欄位的新增、刪除、重新命名與屬性變更（含型別、長度、可空性、預設值、`@db.*`）
- 主鍵、唯一約束、索引、外鍵（FK）與參照行為的新增／刪除／修改
- 其他會改變 MySQL schema 或約束的 Prisma／SQL 變更

只改註解、格式，或不影響資料庫的 generator／datasource 時，不必產生 Migration。

禁止與必須：

1. 會改變 MySQL 資料表、欄位或約束時，只改 `schema.prisma` 或 `prisma/models/**`、不產生 migration → 禁止。
2. 僅在資料庫手動改表、或只用 Client／raw SQL 改結構且不上 migration → 禁止。
3. 使用 `prisma db push`（或其他不產生 migration 檔的同步方式）作為交付 → 禁止（本機、測試、正式皆同）。
4. 會改變資料庫結構或約束的 PR／提交，必須一併包含對應的 `prisma/migrations/**`。
5. 已推送、已被其他環境套用或已合併的 migration 目錄 → 禁止改寫歷史檔；應以新 migration 處理。

### 建立與提交流程

以下流程以本次必要文件已核准、model 已對齊且開發連線已確認為前提。初始 Migration 的文件狀態與已知差異先查 [資料表 Schema 說明]；shadow database 的方案與實作現況見 [資料庫規範]。沒有歷史 Migration 不代表可以略過這些前提。

Development 遷移帳號的具體權限、單一來源 IP 限制與隨機密碼提供方式已確認，統一依 [資料庫規範]；建庫、授權及連線核對依 [Migration Runbook]。設定檔已接上專用變數，不代表實機庫與帳號已建置；建置本身也不會建立業務資料表或執行 Migration。

1. 依 [資料庫規範] 與相關 [`docs/schemas/<table>.md`][資料表 Schema 說明] 修改 `apps/server/prisma/models/<table>.prisma`。必要時可同步調整 `schema.prisma` 的 generator／datasource；不影響資料庫的調整不必產生 Migration。
2. 在 `apps/server` 目錄確認 Development 的 `MIGRATION_DATABASE_URL` 以 `ocs_migrator` 指向 `official_customer_service`，`SHADOW_DATABASE_URL` 指向獨立的 `official_customer_service_shadow`，且 config 已接線、權限已具備；具體配置與尚待實作項目見 [資料庫規範]。Server 的 `DATABASE_URL` 保留應用帳號，不用來代替遷移連線。禁止對正式庫執行 `migrate dev`。初始 Migration 須依下方「初始 Migration 的 SQL 檢視點」先產生 SQL 並停下；以下直接建立並套用的命令僅供一般後續 Migration，且須有本次套用授權：

   ```powershell
   npx prisma migrate dev --name <簡短英文說明>
   ```

3. 檢查產生的 migration SQL 是否符合預期。不符合預期，且該 Migration 仍只在作者本機、尚未推送、尚未合併、尚未被其他環境套用時，刪除該 migration 目錄，並在開發庫重新執行本流程。已推送、已被其他環境套用或已合併時，禁止改寫該歷史檔，另做一支新的 Migration。
4. 提交可以分成多個 commit。推到遠端之前，本次有異動的 [`docs/schemas/<table>.md`][資料表 Schema 說明]、Prisma schema 檔（含 `schema.prisma` 與／或 `models/**`）與新的 `prisma/migrations/<timestamp>_<name>/` 都要齊。
5. 非開發環境的套用、驗證與回退見 [Migration Runbook]。不得以手動改表或 `prisma db push` 代替 Migration。

依 [Prisma migrate dev 說明]，`migrate dev --create-only` 仍可能連線與操作 shadow database，並非離線或純唯讀檢查。若工具要求 reset，不可把原本的建立 Migration 授權當成清空資料的授權。

Prisma 7 不再由 `migrate dev` 自動執行 `prisma generate` 或 seed。Migration SQL、Client 產生與種子資料是不同成果：需要 Client 時另行執行 `npx prisma generate`；種子資料僅在已定義且本次授權時執行。實際命令與 SQL 檢視點見 [Migration Runbook]。

### 初始 Migration 的 SQL 檢視點

2026-10-22 工程師確認：初始 Migration 固定採先產生 SQL、停下檢視、確認後再套用的兩階段流程。

1. 完成必要文件核准、模型對齊與開發／專用 shadow 連線配置後，以 `migrate dev --name <名稱> --create-only` 產生 SQL。
2. 產生後停下，檢視表、欄位、預設值、索引與外鍵等是否符合已確認範圍；此時不得直接套用。
3. 工程師確認 SQL 並授權套用後，再執行 `migrate dev`。有非預期內容時先修正與重新檢視，歷史檔處理仍受上方限制。

此決策只規定初始 Migration 的檢視點；一般後續 Migration 保留既有流程，並依每次任務授權決定是否先使用 `--create-only`。本次文件同步沒有產生或套用 SQL，也沒有核准整份規範。

### 定序與外鍵的 SQL 檢視要求

2026-10-22 工程師已確認初始外鍵行為及本案統一定序；主要規範與逐一列明的 15 個外鍵見 [資料表字元集與定序]、[初始外鍵參照行為]。

- 初始 Migration 的外鍵名稱、本表欄位、參照目標與 `ON DELETE`／`ON UPDATE` 必須與上述清單一致；後續新增或異動外鍵須依對應已核准設計核對，不直接沿用工具預設。
- 初始及後續 Migration 必須核對新增表及涉及文字欄位的 SQL，維持 [資料表字元集與定序]；不得因資料庫預設值正確，就略過 SQL 內的定序檢查。
- 產生的 SQL 若不符已確認定序，須先停在 SQL 檢視點；仍只存在作者本機、未推送、未合併、未被任何環境套用的產物，可在已授權範圍內修正並重新檢視。已推送、已合併或已套用的歷史檔不得改寫，改以新的 Migration 處理。
- 套用後依 [Migration 定序與外鍵核對] 核對實際結構；SQL 檢視通過不代表已套用或完成資料庫驗證。

上述要求不改變初始 Migration 的兩階段流程，也不授權執行 Migration、reset、seed 或 Client 產生。

### Migration 命名

使用 `prisma migrate dev --name` 傳入的名稱：英文、`snake_case`、描述本次異動。範例：

- `create_users`
- `add_users_status`
- `add_orders_user_id_fk`
- `drop_users_legacy_code`

## 關聯文件

- [資料庫規範]：連線、Prisma 目錄、命名與共用欄位。
- [資料表 Schema 說明]：個別資料表欄位定義。
- [ADR-0001]：採用 Prisma 與 MySQL。
- [Migration Runbook]：套用、驗證與回退。
- [部署規範]：正式環境發布與回滾。

[資料庫規範]: ./database.md
[資料表 Schema 說明]: ../../../docs/schemas/README.md
[ADR-0001]: ../../../docs/decisions/ADR-0001-prisma-mysql.md
[Migration Runbook]: ../../../docs/runbooks/migration.md
[部署規範]: ../../../docs/project/deployment.md
[Prisma migrate dev 說明]: https://docs.prisma.io/docs/cli/migrate/dev
[資料表字元集與定序]: ./database.md#資料表字元集與定序
[初始外鍵參照行為]: ./database.md#初始-migration-的外鍵參照行為
[Migration 定序與外鍵核對]: ../../../docs/runbooks/migration.md#定序與外鍵核對
