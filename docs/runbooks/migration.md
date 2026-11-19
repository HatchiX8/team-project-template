# 新專案 Migration 操作邊界

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

說明範本清洗後的遷移責任，適用採用本範本的新專案；本文不授權資料庫操作。

## 範本目標

只保留 User／Role Schema，移除全部舊售服 Migration 與業務 seed，不建立新初始遷移、不 migrate、不 reset／db push。此非既有售服庫升級方案；原庫與 volume 保留。

## 新專案日後步驟

1. 確認 Schema、文件核准、全新資料庫與授權，不以 migrate dev 代替盤點。
2. Development 使用 MIGRATION_DATABASE_URL 與獨立 SHADOW_DATABASE_URL；Server 使用 DATABASE_URL 應用帳號。庫名、帳號、來源限制由新專案設定。
3. 依 [Migration 規範] 建立自己的初始歷史，檢視字元集、定序、外鍵與破壞性 SQL。
4. 經授權才套用並核對。Test／Production 使用核准歷史的 migrate deploy，不用 migrate dev／db push。
5. 角色、帳號與首位 admin 由新專案另外初始化，本範本無預設 seed。

已有表或歷史時，停止空庫假設，先確認來源、備份、保留與回退；不刪 volume 解決歷史不一致。

[Migration 規範]: ../../apps/server/docs/migrations.md
