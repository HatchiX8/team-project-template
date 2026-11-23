# API 契約入口

**文件狀態：待核准。**

供人員管理契約及 API 描述維護使用。

保留 [人員 API]；健康檢查維持 GET /health、回應 status:ok；module-template 是既有示範，不視為正式業務功能。認證依 [授權規格]，回應與錯誤依 [共用規範]。

移除公司、LINE 登入綁定、專案、報修、統計匯出及稽核契約。OpenAPI 以模組 .openapi.ts 明確登錄並彙整為單一 openapi.yaml，目前僅登錄健康檢查與兩項人員 API，配置見 [OpenAPI 使用說明]；範例 CRUD 程式保留供複製，但預設不掛載 /api/templates，沒有增加新的正式業務契約。

[人員 API]: ./orgMaintenance/README.md
[授權規格]: ../modules/access-auth/overview.md
[共用規範]: ../project/conventions.md

[OpenAPI 使用說明]: ../../openapi/README.md

新增文件時，參考[現有API 契約示例]與[公版文件規範]，依實際需求撰寫，並同步更新本入口。

[現有API 契約示例]: ./orgMaintenance/update-user.md
[公版文件規範]: ../shared/documentation-standard.md
