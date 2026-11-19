# API 契約入口

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

供清洗後人員管理及 API 描述維護使用。

保留 [人員 API]；健康檢查維持 GET /health、回應 status:ok；module-template 是既有示範，不視為正式業務功能。認證依 [授權規格]，回應與錯誤依 [共用規範]。

移除公司、LINE 登入綁定、專案、報修、統計匯出及稽核契約。OpenAPI 產生器與產物由後續 Developer 僅保留相應端點；後續程式清洗已更新生成程式及 openapi.yaml，僅登錄健康檢查與兩項人員 API；範例端點仍保留於程式，沒有增加新的正式業務契約。

[人員 API]: ./orgMaintenance/README.md
[授權規格]: ../modules/access-auth/overview.md
[共用規範]: ../project/conventions.md
