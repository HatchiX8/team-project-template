# 共用範本前端路由

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

定義清洗後頁面與版面邊界，適用 App Router。

## 保留與移除

保留首頁、既有 module-template／頁面範本與 /maintenance 人員管理；移除專案、報修、廠商單、統計及其原型。不恢復登入／綁定入口。

移除 AppShell 及 Root Layout 接線，保留 StoreProvider、NextIntlClientProvider、ToastHost。Header／Menu 僅為通用 props 元件，不讀取公司、售服角色或固定通知數，由新專案自行組裝。

## 授權及狀態頁

人員頁面依 [人員流程] 顯示查詢、表格、編輯；沒有全站登入導頁器不代表 API 開放，非 admin／未登入如實呈現錯誤，不提供假管理員。

loading、error、not-found 沿用通用元件與語系。移除角色首頁、售服選單、LINE 頭像與綁定導頁，不用原型資料冒充 API。

[人員流程]: ../../../docs/modules/orgMaintenance/flows.md
