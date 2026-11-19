# 本機開發操作入口

**文件狀態：草稿。** 2026-11-19 依工程師要求重新整理，待核准；既有決策與未決事項維持原意。

供新成員定位清洗後的安裝步驟，適用本機 Web／Server。

依 [開發指南] 安裝依賴、複製範例、準備 MySQL，再啟動應用。Redis 選用，不需要 LINE／ngrok。本輪不啟動服務或準備實際資料庫。

只保留 Schema，沒有可直接套用的初始 Migration／seed；新專案先完成自己的初始化，見 [Migration 手冊]。沒有登入入口時，人員 API 仍不開放匿名。

[開發指南]: ../project/development.md
[Migration 手冊]: ./migration.md
