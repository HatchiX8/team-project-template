# 共用範本前端路由

**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

定義清洗後頁面與版面邊界，適用 App Router。

## 保留與移除

保留首頁、既有 module-template／頁面範本與 /maintenance 人員管理；移除專案、報修、廠商單、統計及其原型。不恢復登入／綁定入口。

移除 AppShell 及 Root Layout 接線，保留 StoreProvider、NextIntlClientProvider、ToastHost。Header／Menu 僅為通用 props 元件，不讀取公司、售服角色或固定通知數，由新專案自行組裝。

## 授權及狀態頁

人員頁面依 [人員流程] 顯示查詢、表格、編輯；沒有全站登入導頁器不代表 API 開放，非 admin／未登入如實呈現錯誤，不提供假管理員。

loading、error、not-found 沿用通用元件與語系。移除角色首頁、售服選單、LINE 頭像與綁定導頁，不用原型資料冒充 API。

[人員流程]: ../../../docs/modules/orgMaintenance/flows.md

## 首頁與範例

| 路徑 | 用途 |
| --- | --- |
| / | 專案名稱、說明及展示／人員管理入口 |
| /examples | 元件外觀展示與本機資料 Feature 範例，不連線後端 |
| /page-template、`/page-template/[id]` | 保留原樣的空白路由骨架，頁面回傳 null |
| /maintenance | 既有受授權限制的人員管理 |

page-template/_block/block-template 補為可複製的 Server Block 範例，但不掛入空白 page-template 路由，也不由其他路由跨頁引用。features/module-template 是教學骨架，本輪只在 /examples 展示；真實功能仍遵守跨兩個 Page 才提升為 Feature 的規則。
