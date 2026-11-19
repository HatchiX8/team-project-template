# Server 文件入口

**文件狀態：草稿。** 依本輪已確認的後端清洗決策更新，待核准；既有未決事項維持未決。

供後端開發人員定位共用規範與保留模組；清洗範圍見 [專案概覽]。

[後端架構]、[資料庫]、[Migration]、[交易]、[Log]、[Redis] 與 [模組入口] 為主要閱讀路徑。Redis 選用；沒有預設排程、附件、Excel、稽核或 LINE 整合。

既有通用 [背景工作設計原則] 保留供未來另行選型參考，不要求保留已無使用端的排程套件或註冊入口。

[專案概覽]: ../../../docs/project/overview.md
[後端架構]: ./architecture.md
[資料庫]: ./database.md
[Migration]: ./migrations.md
[交易]: ./transactions.md
[Log]: ./logging.md
[Redis]: ./redis.md
[模組入口]: ../../../docs/modules/README.md
[背景工作設計原則]: ./background-jobs.md

## 本輪清洗後的使用邊界

- module-template 保留為可複製範例，使用 template.* 檔名，預設不掛載 /api/templates；各層責任與啟用方式見 [範例模組]。
- 人員專屬驗證移至 orgMaintenance/maintenance.schemas.ts，API 欄位與規則維持不變。
- HTTP 沿用同源 /api，不預設使用 CORS。
- 沒有預設系統操作者常數；public/ 只預留靜態資源用途，不提供附件或上傳。
- Redis 與檔案 Log 保留為選用能力；Log 套件與環境設定尚未接入 Logger，不會自動寫入檔案。

本輪實質修改的文件維持草稿待核准；未修改或只替換等義範例的已核准文件不因此降為草稿。原有日期 Adapter 與背景追蹤等未決事項仍保留。

[範例模組]: ../src/modules/module-template/README.md
