# 通用人員管理

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

保留帳號列表、姓名、角色及啟停，供新專案接入自己的登入方式。沿用 orgMaintenance 與 /maintenance 位置，不因清洗重新命名模組。

## 功能與邊界

admin 可列出 active／disabled 人員、修改姓名、admin／user 角色及啟停；保護最後一名啟用 admin。

移除公司 CRUD、內外部分類、綁定憑證、固定內部公司、報修交接、LINE 圖文選單及 refresh 撤銷。不提供建立／硬刪帳號、角色管理與最近登入紀錄；不使用假資料繞過 API 授權。

## 文件入口

[權限]、[資料規則]、[流程]、[API 入口]。

[權限]: ./permissions.md
[資料規則]: ./data-rules.md
[流程]: ./flows.md
[API 入口]: ../../api-contracts/orgMaintenance/README.md
