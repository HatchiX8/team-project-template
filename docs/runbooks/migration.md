# Migration Runbook

> **文件狀態：已核准。**

## 文件用意

說明在 `apps/server` 執行 Prisma Migration 的操作步驟，涵蓋本機建立、非開發環境套用、驗證、失敗處理與回退注意。

**何時必須建立 migration、禁止事項與命名**以 [`migrations.md`](../../apps/server/docs/migrations.md) 為準；本文件不重複那些規則。部署管線與備份細節見 [`deployment.md`](../project/deployment.md)。

## 適用範圍

- 適用：在 `apps/server` 建立／檢查／套用 Prisma migration 的操作步驟。
- 不適用：開發規範（[`migrations.md`](../../apps/server/docs/migrations.md)）、發布管線與環境拓樸（[`deployment.md`](../project/deployment.md)）。

## 前置條件

1. 工作目錄為 `apps/server`。
2. 該環境的 Prisma 連線變數已設定且可連線（見 [環境設定]）：Development 使用 `MIGRATION_DATABASE_URL` 與 `SHADOW_DATABASE_URL`，Test／Production 維持原 `DATABASE_URL` 設定。Workbench Connection 與 PowerShell 的 `MYSQL_PASSWORD` 不會自動設定這些 URL。
3. 本次涉及的表文件、共用資料庫與 Migration 依據已核准，結構變更已依 [後端 Migration 規範]／[資料庫規範] 對齊 Prisma model。
4. **禁止** `prisma db push` 或僅手動改 DB 作為交付（見 [`migrations.md`](../../apps/server/docs/migrations.md)）。
5. Development 已依 [資料庫規範] 的已確認名稱、帳號與權限範圍，完成專用 shadow database、遷移帳號、必要授權及 config 接線；配置決策不代表已完成實作。
6. 初始及後續 Migration 的 SQL 均須符合 [資料表字元集與定序]；初始 15 個外鍵依 [初始外鍵參照行為] 逐一核對。實際套用前後的檢查見下方「定序與外鍵核對」。

## 初始 Migration 前的唯讀盤點

先核對下列資訊，不以 `migrate dev`、`db push` 或 reset 代替盤點：

| 面向 | 核對內容 | 2026-10-22 盤點結果 |
| --- | --- | --- |
| 文件與模型 | 表文件狀態、欄位與約束落差 | 12 份表文件有 7 份仍為草稿，Company 狀態與 model 不同；入口見 [資料表 Schema 說明] |
| Repository 歷史 | `prisma/migrations` 是否存在 | 尚無該目錄 |
| 資料庫實況 | 目標庫內的表、`_prisma_migrations` | 當次開發庫為空，未見上述 Migration 表 |
| Prisma 連線 | 實際環境檔或程序變數 | 當次未建立 `apps/server/.env.development`，盤點程序也未設定 `DATABASE_URL` |
| MySQL 服務 | 對外位址、版本、時區 | `127.0.0.1:9997/official_customer_service`，MySQL 8.4 系列，`+08:00` |
| Shadow 準備 | config、帳號權限與獨立目標 | config 尚無 `shadowDatabaseUrl`；應用帳號僅具本案資料庫權限 |

以上是當次觀察，不是所有環境的固定狀態；實際執行前重新核對。連線資訊只記錄主機、Port、庫名與環境，不輸出完整含密碼 URL。

盤點後，12 份表文件均已由工程師核准，Company 的 `pending` 與預設值亦已對齊；當前文件狀態與靜態結構核對結果見 [資料表 Schema 說明] 的更新紀錄。上表不再作為當前阻礙清單。

盤點後已確認 Development 以 `ocs_migrator` 遷移 `official_customer_service`，並使用 `official_customer_service_shadow` 作為獨立 shadow 庫；本機端點為 `127.0.0.1:9997`。具體 SQL 權限、來源主機限制與密碼方式已確認，見 [資料庫規範]。本機 B 任務的後續建置與驗證結果見下方紀錄，與上述初次盤點分開記錄。

本機的環境載入方式以 [資料庫規範] 為準，使用 `NODE_ENV=development` 選取 `apps/server/.env.development`。Development 的 `prisma.config.ts` 已接上 `MIGRATION_DATABASE_URL` 與 `SHADOW_DATABASE_URL`，但實際建庫、帳號、授權與連線尚須核對。Server 的 `DATABASE_URL` 保留應用帳號。各 URL 的密碼部分如含特殊字元需 percent-encoding；Workbench 可連線只證明服務與該組連線可用，不證明 Prisma 已取得相同設定。

若資料庫已有表或 Migration 紀錄，不能直接套用「空庫初始化」假設，應先另行釐清來源與歷史。`prisma validate` 可檢查 schema，`prisma migrate status` 可比對遷移歷史；兩者都不能取代文件核准或完整的結構比對。

## 本機／開發：Shadow 庫與遷移帳號建置

本節記錄工程師已確認的建置方案，僅適用 MySQL 8.4／Prisma 7.10 的 Development 環境。權限清單的主要來源為 [資料庫規範]；以下是供各工程師本機使用的 SQL 範例，閱讀文件不代表已完成建置或取得執行授權。建置須有獨立授權，不包含 Migration 或 reset；本機 B 任務的實際結果另列於下方。

### 執行前核對

1. 確認連線目標為本案 Docker MySQL：Windows 端 `127.0.0.1:9997`。由與 Prisma 相同的 Windows 連線路徑核對來源，不以容器內管理員連線的來源代替。

   ```sql
   SELECT
     USER() AS connection_identity,
     CURRENT_USER() AS matched_account,
     @@GLOBAL.partial_revokes AS partial_revokes;

   SHOW CREATE DATABASE `official_customer_service`;
   SELECT
     @@character_set_server AS default_character_set,
     @@collation_server AS default_collation;
   ```

2. 由 `USER()` 的來源部分核對 MySQL 所見的單一來源 IP，作為下方 `<SOURCE_IP>`；`CURRENT_USER()` 表示實際匹配的帳號，不用其 Host 萬用字元作為來源 IP。若無法確認實際 IP，先停止，不自行填入 `localhost`、`127.0.0.1` 或 `%`。Host 規則見 [MySQL 帳號 Host 說明]。
3. 使用管理員連線核對既有資源：

   ```sql
   SELECT User, Host
   FROM mysql.user
   WHERE User = 'ocs_migrator';

   SELECT SCHEMA_NAME
   FROM information_schema.SCHEMATA
   WHERE SCHEMA_NAME = 'official_customer_service_shadow';
   ```

   若帳號或 Shadow 庫已存在，先確認用途、內容及既有權限，不重設密碼、不清空資料，也不直接疊加授權。業務庫應已存在，不在本步重新建立。
4. 比對業務庫的字元集／定序與伺服器預設。下方 `CREATE DATABASE` 未指定這些值，只適用兩者一致時；不一致時，先依實際業務庫值調整並檢視建庫 SQL，不自行選另一組設定。
5. 核對 `partial_revokes`。下方 `GRANT` 以 `OFF` 為前提，透過 `\_` 將底線視為字面字元；若為 `ON`，兩個 `ON` 目標分別改為 `` `official_customer_service`.* `` 與 `` `official_customer_service_shadow`.* ``，不加反斜線。不為本步改動全域設定。詳見 [MySQL GRANT 說明]。

### 建庫與授權 SQL

下方範例的前提是 Shadow 庫與帳號不存在、`partial_revokes = OFF`、字元集／定序已核對。管理員須先將所有 `<SOURCE_IP>` 替換為核對後的同一來源 IP，再檢視與執行；不得原樣貼上執行。

```sql
CREATE DATABASE `official_customer_service_shadow`;

CREATE USER 'ocs_migrator'@'<SOURCE_IP>'
  IDENTIFIED BY RANDOM PASSWORD;

GRANT
  CREATE, ALTER, DROP, INDEX, REFERENCES,
  SELECT, INSERT, UPDATE, DELETE
ON `official\_customer\_service`.*
TO 'ocs_migrator'@'<SOURCE_IP>';

GRANT
  CREATE, ALTER, DROP, INDEX, REFERENCES,
  SELECT, INSERT, UPDATE, DELETE
ON `official\_customer\_service\_shadow`.*
TO 'ocs_migrator'@'<SOURCE_IP>';

SHOW GRANTS FOR 'ocs_migrator'@'<SOURCE_IP>';
```

`CREATE USER` 由 MySQL 產生並回傳隨機密碼，工程師在本機直接接收、保存；不把結果貼入聊天、文件、Git 或交接輸出。密碼處理語法見 [MySQL CREATE USER 說明]。將密碼經 URL 編碼後，僅填入本機 `apps/server/.env.development` 的 `MIGRATION_DATABASE_URL` 與 `SHADOW_DATABASE_URL`，兩個 URL 分別指向業務庫與獨立 Shadow 庫。Server 的 `DATABASE_URL` 保留原應用帳號。

### 建置後核對與停點

- 核對 `SHOW GRANTS` 僅有 [資料庫規範] 列定的兩庫權限，不含其他庫、角色或 `GRANT OPTION`。`USAGE ON *.*` 表示無全域操作權限，不將該行誤認為全域授權。
- 分別以兩個遷移 URL 的對應連線檢查 `SELECT DATABASE(), CURRENT_USER();` 與 `SELECT 1;`，確認目標庫及匹配帳號，不輸出完整 URL 或密碼。
- 上述檢查只證明連線、帳號與授權列示符合預期，不宣稱已實測全部 DDL 或完成 Migration。
- 建置與核對完成後停下，記錄結果但不記錄密碼；初始 Migration 仍依下一節先產生 SQL、檢視後再套用。

### 2026-10-22 本機建置紀錄

以下來自本對話已完成的 Developer B 任務；本次文件同步僅整理該次結果，未重新連線資料庫。此紀錄只適用當次工程師本機，不表示其他人的環境已建置，也不代表之後的連線狀態持續有效。

| 項目 | 當次結果 |
| --- | --- |
| MySQL 端點與版本 | Windows 端 `127.0.0.1:9997`，MySQL `8.4.11` |
| 來源帳號限制 | MySQL 看見的 Windows 來源為 `172.18.0.1`；建立 `ocs_migrator@172.18.0.1`，未使用 `%` |
| 資料庫 | 業務庫 `official_customer_service` 已存在；新建 `official_customer_service_shadow` |
| 字元集／定序 | 兩庫均為 `utf8mb4`／`utf8mb4_0900_ai_ci`；當次 `partial_revokes = OFF` |
| 權限 | `SHOW GRANTS` 僅列出已確認的兩庫權限及無操作權限的 `USAGE`；無其他全域操作權限、角色或 `GRANT OPTION` |
| 憑證保存 | MySQL 產生隨機密碼，僅保存於 Git 已排除的本機 `.env.development`；未輸出密碼 |
| Windows 連線核對 | 兩個遷移 URL 均匹配 `ocs_migrator@172.18.0.1`，目標庫正確，`SELECT 1` 成功 |
| 表與 Migration | 當次兩庫表數皆為 `0`，未建立業務資料表、未產生或套用 Migration；未實測全部 DDL |

當次新建的 `apps/server/.env.development` 僅保存 `MIGRATION_DATABASE_URL` 與 `SHADOW_DATABASE_URL`，不代表完整 Server 啟動環境已填妥。後續應依 [環境設定] 補入應用連線與其他必要值，保留已產生的遷移憑證；其他工程師應依自己的來源 IP 及本機資源重新核對，不照抄本表 IP 建置。

## 本機／開發：初始 Migration

2026-10-22 工程師確認初始 Migration 採兩階段：先產生 SQL，停下檢視，確認後再套用。本流程已核准；文件核准不代表已授權執行下列指令，仍須符合本次任務範圍與前置條件。

1. 完成上方前置條件，確認 `MIGRATION_DATABASE_URL` 指向**開發庫** `official_customer_service`，`SHADOW_DATABASE_URL` 指向 `official_customer_service_shadow`，兩者以 `ocs_migrator` 連線，並具備所需權限。
2. 在已取得建立 Migration 的任務授權後，先產生 SQL：

   ```powershell
   npx prisma migrate dev --name <簡短英文說明> --create-only
   ```

   命名見 [`migrations.md`](../../apps/server/docs/migrations.md#migration-命名)。

   依 [Prisma migrate dev 說明]，`--create-only` 仍會使用 shadow database，也可能因 drift 要求 reset，不能視為完全不觸及資料庫；出現此提示時先停止，另行確認原因與授權。

3. 產生 SQL 後停下，檢視 `prisma/migrations/<timestamp>_<name>/migration.sql`，核對表、欄位、預設值、索引、唯一約束、外鍵參照行為與定序。初始外鍵及定序依本節「定序與外鍵核對」檢查。不符合預期時依 [Migration 定序與外鍵檢視要求] 處理；不得改寫已推送、已合併或已被其他環境套用的歷史檔。
4. 工程師確認 SQL 並授權套用後，才執行：

   ```powershell
   npx prisma migrate dev
   ```

   套用前重新確認 model 與已檢視的 SQL 沒有未確認變更；若工具另要求產生新 Migration 或 reset，先停止重新確認。
5. Prisma 7 不會隨 `migrate dev` 自動產生 Client；需要時另執行 `npx prisma generate`。Seed 亦不會自動執行；角色與內部公司等初始資料需另有已確認的種子資料設計與執行授權，操作步驟見[初始資料操作手冊]。
6. 提交可以分成多個 commit。推到遠端之前，有異動的 `docs/schemas/<table>.md`、Prisma schema／`models/**` 與新 migration 目錄都要齊。

### 一般後續 Migration

一般後續 Migration 保留 [後端 Migration 規範] 的既有流程：任務允許建立並套用時，可執行 `npx prisma migrate dev --name <簡短英文說明>`；任務只允許先建立 SQL 時使用 `--create-only` 並停下。初始 Migration 必須先檢視 SQL 的決策不自動擴張為所有後續 Migration 的固定流程。

初始及後續 Migration 均須依 [Migration 定序與外鍵檢視要求] 核對並維持本案定序。工具產物不符時先停止套用，依產物是否已推送、合併或套用決定修正方式，不以直接改既有資料庫取代 Migration。

### 定序與外鍵核對

以下僅為核對方法，執行仍須符合本次任務授權；本次文件同步未執行這些 SQL，也未重新連線或確認任何資料庫的現況。

套用前：

1. 檢視本次 Migration 的 SQL，新增表須明確維持 [資料表字元集與定序]；文字欄位若另有定序設定，也須符合該規範。只看到資料庫預設值相同，不算完成核對。
2. 初始 Migration 的 15 個外鍵逐一比對 [初始外鍵參照行為]，核對名稱、本表欄位、參照目標及刪除／更新行為；後續異動依各自已核准設計核對。
3. 有不符時依 [Migration 定序與外鍵檢視要求] 停下處理，修正後重新檢視；未確認前不套用。

取得套用授權並完成 Migration 後，可在已確認的目標庫執行以下唯讀查詢，再與本次 SQL、規範比對：

```sql
SELECT TABLE_NAME, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_TYPE = 'BASE TABLE'
  AND TABLE_NAME <> '_prisma_migrations'
ORDER BY TABLE_NAME;

SELECT TABLE_NAME, COLUMN_NAME, CHARACTER_SET_NAME, COLLATION_NAME
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME <> '_prisma_migrations'
  AND CHARACTER_SET_NAME IS NOT NULL
ORDER BY TABLE_NAME, ORDINAL_POSITION;

SELECT TABLE_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME,
       DELETE_RULE, UPDATE_RULE
FROM information_schema.REFERENTIAL_CONSTRAINTS
WHERE CONSTRAINT_SCHEMA = DATABASE()
ORDER BY TABLE_NAME, CONSTRAINT_NAME;
```

以上查詢不涵蓋所有欄位與約束的完整驗證。外鍵本表／參照欄位仍須以 `SHOW CREATE TABLE` 等唯讀方式核對；Migration 成功狀態、表數或外鍵數相同，均不能單獨證明結構符合預期。

### 驗證

- [ ] `migrate dev` 成功；SQL 已人工檢視。
- [ ] 開發庫結構符合預期（必要時用 `prisma migrate status`）。
- [ ] 推遠端前，表文件、Prisma 與新 migration 已齊。
- [ ] 核對新增表、主鍵、唯一約束、索引、外鍵參照行為及預設值；不只確認表名出現。
- [ ] 已依「定序與外鍵核對」比對 SQL 與實際資料表／文字欄位定序，並核對本次外鍵行為。
- [ ] Client 產生與 seed 的執行狀態分開記錄，不以 Migration 成功宣稱應用資料已就緒。

## 非開發環境：套用已存在的 Migration

只套用版控中已審核的 migration；**不得**在該環境用 `migrate dev` 產生新 migration。

**原則**：先 `migrate deploy` 成功，再切換依賴新結構的應用。發布順序細節見 [`deployment.md`](../project/deployment.md)。

1. 確認部署產物中的 `prisma/migrations/**` 與審核版本一致；`DATABASE_URL` 對應正確環境。
2. （建議）`npx prisma migrate status`
3. `npx prisma migrate deploy`
4. 再跑 `npx prisma migrate status`，確認無 pending／失敗。

### 驗證

- [ ] `migrate deploy` 成功；status 符合預期。
- [ ] 已依「定序與外鍵核對」確認本次 SQL 與實際結構符合已核准定序及外鍵設計。
- [ ] 應用能以該環境設定完成與 DB 相關的基本健康檢查（檢查項見部署規範）。

## 失敗時

| 情況 | 應做 | 禁止 |
| --- | --- | --- |
| `migrate deploy` 失敗 | 停止應用切換；保留錯誤輸出；評估可否重試或需修復 | 忽略錯誤繼續發新版 |
| 開發階段 SQL 不符預期 | 依 [`migrations.md`](../../apps/server/docs/migrations.md) 處理；已推送、已被其他環境套用或已合併的 migration 禁止改寫歷史 | 手改已部署庫後假裝成功 |
| 連錯資料庫 | 立即停止；重核該環境的連線變數（Development 為 `MIGRATION_DATABASE_URL`／`SHADOW_DATABASE_URL`，非開發為 `DATABASE_URL`） | 在錯誤庫上重跑 |

## 回退注意

- Prisma **沒有**一鍵 down；不可假設 `migrate deploy` 可反向執行。
- 回退應用 ≠ 回退 DB；結構仍相容舊版時，優先只回退應用。
- 新結構已套用且舊應用不相容時，優先 forward 修復（新 migration 或熱修應用）。
- 必須還原結構時：自備份還原，或審核新的還原用 migration；禁止未記錄的手動改表。
- 破壞性變更（drop、改型別、刪資料、不可逆 backfill 等）套用前須有風險與還原構想；備份策略見 [`deployment.md`](../project/deployment.md)。

## 關聯文件

- [後端 Migration 規範]：建立條件、命名、歷史與提交要求。
- [資料庫規範]：連線載入、schema 目錄與 shadow database 決策。
- [資料表 Schema 說明]：文件狀態與已知模型差異。
- [環境設定]：環境變數與機密資料管理。
- [部署規範]：發布與回滾流程。
- [初始資料操作手冊]：種子資料與第一位系統管理員。
- [Prisma migrate dev 說明]：命令行為、`--create-only` 與 Prisma 7 變化。

[後端 Migration 規範]: ../../apps/server/docs/migrations.md
[資料庫規範]: ../../apps/server/docs/database.md
[資料表 Schema 說明]: ../schemas/README.md
[環境設定]: ../project/environments.md
[部署規範]: ../project/deployment.md
[初始資料操作手冊]: ./initial-data.md
[Prisma migrate dev 說明]: https://docs.prisma.io/docs/cli/migrate/dev
[MySQL GRANT 說明]: https://dev.mysql.com/doc/refman/8.4/en/grant.html
[MySQL 帳號 Host 說明]: https://dev.mysql.com/doc/refman/8.4/en/account-names.html
[MySQL CREATE USER 說明]: https://dev.mysql.com/doc/refman/8.4/en/create-user.html
[資料表字元集與定序]: ../../apps/server/docs/database.md#資料表字元集與定序
[初始外鍵參照行為]: ../../apps/server/docs/database.md#初始-migration-的外鍵參照行為
[Migration 定序與外鍵檢視要求]: ../../apps/server/docs/migrations.md#定序與外鍵的-sql-檢視要求
