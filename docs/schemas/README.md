# Schema 文件入口

**文件狀態：待核准。**

適用精簡範本，只保留 [users] 與 [roles]。欄位以各表文件為準，共用規則見 [資料庫規範]。

移除 companies、projects、project_members、project_equipments、project_reports、report_logs、report_attachments、vendor_tickets、login_records、api_request_records、refresh_tokens 的模型與文件。

Prisma generator／datasource 與多檔組織沿用既有規範。範本尚無初始 Migration／seed；新專案確定資料結構後依 [Migration 規範] 建立自己的歷史。資料庫操作須依目標環境確認授權。

[users]: ./users.md
[roles]: ./roles.md
[資料庫規範]: ../../apps/server/docs/database.md
[Migration 規範]: ../../apps/server/docs/migrations.md

新增文件時，參考[現有Schema 文件示例]與[公版文件規範]，依實際需求撰寫，並同步更新本入口。

[現有Schema 文件示例]: ./users.md
[公版文件規範]: ../shared/documentation-standard.md
