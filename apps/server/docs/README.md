# Server 文件入口

> **文件狀態：草稿。** 2026-11-18 依本聊天已確認的清洗決策修訂，待工程師核准。本文描述清洗後目標；程式、設定與資料庫尚未依本文變更。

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
