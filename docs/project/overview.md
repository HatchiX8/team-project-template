# 團隊共用專案範本概覽

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

本文定義清洗後的範本範圍，供核准及後續實作。適用 Web、Server、Schema、依賴、環境、部署及相關文件。本輪不操作實際資料庫。

## 已確認的清洗決策

| 項次 | 選擇 | 清洗後要求 |
| --- | --- | --- |
| 1 | A | 保留通用 JWT 授權骨架，移除 LINE、公司綁定與售服角色；不新增登入或 token 簽發 |
| 2 | B | 移除公司業務，保留通用人員列表、名稱與啟停管理 |
| 3 | A | 移除專案頁面、API、模型；保留 module-template |
| 4 | B | 移除報修、廠商單、統計、Excel 匯出及無其他使用端的依賴 |
| 5 | A | 移除 LINE 通知、圖文選單解除、報修排程及無其他使用端的排程依賴 |
| 6 | A | 保留記憶體登入狀態、Bearer 注入、401 單次換票擴充介面；移除頭像持久化、公司錯誤；不新增登入／換票 API |
| 7 | C | 移除 AppShell 及全站接線，保留通用 Header、Menu 元件 |
| 8 | B | 移除附件、上傳工具及無其他使用端的 Multer 依賴 |
| 9 | B | 移除登入及 API 頻率稽核查詢、模型、文件 |
| 10 | C | 只保留精簡 Schema，移除舊 Migration 與業務 seed；由新專案建立初始遷移 |
| 11-1 | A | Redis 保留為選用能力，解除 Server 必要連線及預設 Compose 啟動要求 |
| 11-2 | B | 移除 ngrok、相關環境與 Next.js 開發來源設定 |
| 11-3 | A | 清除已移除業務的文件、OpenAPI 描述、語系與原型；保留通用規範、元件及範例 |
| 12 | A | 僅 admin／user；admin 管理人員，保護最後一名啟用 admin 不被停用或降級 |
| 13 | A | 移除 refresh token 模型；換票儲存與撤銷由新專案另行設計 |

## 保留能力與邊界

- 保留 npm workspaces、Next.js／React／Tailwind、Express、Prisma／MySQL、HTTP、共用錯誤、驗證、分頁、日期、Toast、元件、模組範例與 Agent 流程，不因清洗升級技術版本。
- 人員管理沿用 /maintenance 與 orgMaintenance 位置，移除公司及分類，不新增建立／刪除帳號 API。
- User、Role 保留兩模型及其角色 FK；角色僅 admin／user，不新增角色管理 API。
- 首頁及範例可直接瀏覽；人員 API 仍須認證與 admin 權限，不能因沒有登入入口就開放匿名。
- Header／Menu 僅接收通用 props，不依賴 Store、公司、售服選單或固定假通知數；由新專案組裝。
- 不提供登入、續登、初始帳號與首位管理員建立流程；不使用假 admin 或預設 token 繞過授權。

## 文件與實作狀態

2026-11-18 已完成文件修訂，2026-11-19 工程師確認後執行程式、模型、依賴、語系、原型與編排清洗。已完成靜態檢查及替代資料存取的 API 行為核對；未操作實際資料庫，未執行 Tester 正式測試。文件核准不授權資料庫遷移、重設、刪庫或寫入。

舊業務文件依決策清除，原文留在 Git 歷史，不建立封存副本。後續實作需核對舊頁面／API 不再掛載、保留授權仍有效、無殘留引用、Redis 未啟用不阻擋啟動，以及 lockfile、lint、typecheck、build 與可行行為驗證；正式測試另由 Tester 執行。

## 關聯文件

[系統架構]、[授權規格]、[人員管理]、[Schema]、[環境設定]、[部署規範]。

[系統架構]: ./architecture.md
[授權規格]: ../modules/access-auth/overview.md
[人員管理]: ../modules/orgMaintenance/overview.md
[Schema]: ../schemas/README.md
[環境設定]: ./environments.md
[部署規範]: ./deployment.md
