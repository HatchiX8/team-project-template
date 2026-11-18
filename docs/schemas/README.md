# Schema 文件入口

> **文件狀態：草稿。** 2026-11-18 依本聊天已確認的清洗決策修訂，待工程師核准。本文描述清洗後目標；程式、設定與資料庫尚未依本文變更。

適用精簡範本，只保留 [users] 與 [roles]。欄位以各表文件為準，共用規則見 [資料庫規範]。

移除 companies、projects、project_members、project_equipments、project_reports、report_logs、report_attachments、vendor_tickets、login_records、api_request_records、refresh_tokens 的模型與文件。

Prisma generator／datasource 與多檔組織沿用既有規範。移除舊 Migration／業務 seed，不建立新初始遷移；新專案確定資料結構後依 [Migration 規範] 建立自己的歷史。本輪不操作資料庫。

[users]: ./users.md
[roles]: ./roles.md
[資料庫規範]: ../../apps/server/docs/database.md
[Migration 規範]: ../../apps/server/docs/migrations.md
