# API 契約入口

> **文件狀態：草稿。** 2026-11-18 依本聊天已確認的清洗決策修訂，待工程師核准。本文描述清洗後目標；程式、設定與資料庫尚未依本文變更。

供清洗後人員管理及 API 描述維護使用。

保留 [人員 API]；健康檢查維持 GET /health、回應 status:ok；module-template 是既有示範，不視為正式業務功能。認證依 [授權規格]，回應與錯誤依 [共用規範]。

移除公司、LINE 登入綁定、專案、報修、統計匯出及稽核契約。OpenAPI 產生器與產物由後續 Developer 僅保留相應端點；本輪不改生成程式或 openapi.yaml，不宣稱描述已同步。

[人員 API]: ./orgMaintenance/README.md
[授權規格]: ../modules/access-auth/overview.md
[共用規範]: ../project/conventions.md
