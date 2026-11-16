# ADR-0001：採用 Prisma 與 MySQL

> 記錄 ORM、資料庫引擎與 Prisma 設定責任。
>
> **文件狀態：已核准。** 對齊 Prisma 7 連線 URL 位置。

## 狀態

原決策於 2026-10-06 已接受；保留採用 Prisma／MySQL 與命名方向。2026-10-22 依 [Prisma 7 升級說明] 將原文的連線 URL 位置由 schema 修正為 config，並記錄開發遷移的連線分離責任。上述修訂及本次現況同步已由工程師確認核准；文件核准不代表授權執行資料庫操作。

## 背景與問題

原決策提出時，`apps/server` 需先確認資料庫引擎與唯一 ORM，才能撰寫第一版 `schema.prisma`、Migration 與連線設定。當時 repository 已安裝 `prisma`／`@prisma/client`，尚待本 ADR 宣告選型；目前選型以本文件「最終決策」為準。

## 評估選項

| 面向 | 選項 | 說明 |
| --- | --- | --- |
| ORM | Prisma／其他 | 專案已安裝 Prisma，且後端目錄約定已指向 `infrastructure/database` 與 `apps/server/prisma` |
| 引擎 | MySQL／PostgreSQL／其他 | 需選定一種作為正式環境與 schema `provider` |

## 取捨與理由

- 以 Prisma 作為後端唯一 ORM，避免多套資料存取堆疊並行。
- 正式資料庫引擎採 MySQL，與既有運維／部署假設對齊。
- Server 應用連線透過 `DATABASE_URL`；Development 遷移連線另依下方分離。generator 使用 `prisma-client-js`。

## 最終決策

1. **正式採用 Prisma** 作為 `apps/server` 唯一 ORM。
2. **資料庫引擎為 MySQL**。
3. Prisma 正式設定：
   - `generator`：`provider = "prisma-client-js"`
   - `datasource`：在 `prisma/schema.prisma` 宣告 `provider = "mysql"`。
   - 連線 URL：放在 `prisma.config.ts` 的 `datasource.url`，不放在 schema 內。Development 已讀取 `MIGRATION_DATABASE_URL`，並將 `SHADOW_DATABASE_URL` 接到 `datasource.shadowDatabaseUrl`；Test／Production 維持讀取 `DATABASE_URL`。
4. Server 應用連線變數名稱固定為 `DATABASE_URL`；Development／Test／Production 的 `apps/server/.env.*.example` 與 [環境設定] 須同步記載。Development 遷移專用變數依下節配置，不改變 Test／Production 的必填要求。
5. 表／欄位命名採寫法 A：資料庫為 snake_case；Prisma model 為 PascalCase、欄位與後端 Service／Type 為 camelCase，以 `@map`／`@@map` 對應。
6. 全表基礎稽核欄位規則見 `apps/server/docs/database.md`（含 `CHAR(36)`、可空的 `update_id`／`update_time`、本地時區語意）。

## 後續影響

- 更新 `apps/server/docs/database.md` 關閉待確認事項。
- 更新 `apps/server/src/infrastructure/database/README.md`，移除「待正式導入」表述。
- 第一版 `schema.prisma` 與 Migration 依本 ADR 與 `database.md` 實作（由 Developer 執行）。
- 不得再引入第二套 ORM 作為正式寫入路徑，除非另開 ADR 廢止或修正本決策。

## 連線設定的責任

Prisma CLI 由 `prisma.config.ts` 取得 schema 目錄、Migration 路徑與連線 URL。專案目前以共用載入器載入 Server 對應環境檔；實際位置與使用方式見 [資料庫規範]。CLI 設定可載入不代表 Prisma Client 已建立或應用程式已可查詢資料。

2026-10-22 工程師確認 Development 配置：以 `ocs_migrator` 遷移 `official_customer_service`，專用 shadow 庫為 `official_customer_service_shadow`，權限僅限這兩個庫的遷移所需操作，不授予全域或其他庫權限。已確認的具體 SQL 權限、單一來源 IP 限制與隨機密碼提供方式，統一維護於 [資料庫規範]。

`MIGRATION_DATABASE_URL` 與 `SHADOW_DATABASE_URL` 保存在本機 `apps/server/.env.development`，`apps/server/prisma.config.ts` 已分別接上開發遷移目標與 shadow 連線，並檢查這兩個變數。Server 保留應用帳號與 `DATABASE_URL`；變數契約見 [環境設定]。各工程師須自行完成本機建庫、帳號與授權；已完成的本機 B 任務結果見 [本機建置紀錄]，不推定其他環境亦已完成。

## 關聯文件

- [資料庫規範]：Prisma 目錄、連線載入及共用欄位。
- [Prisma 7 升級說明]：連線 URL 與顯式環境載入的工具依據。

[資料庫規範]: ../../apps/server/docs/database.md
[環境設定]: ../project/environments.md
[本機建置紀錄]: ../runbooks/migration.md#2026-10-22-本機建置紀錄
[Prisma 7 升級說明]: https://docs.prisma.io/docs/guides/upgrade-prisma-orm/v7
