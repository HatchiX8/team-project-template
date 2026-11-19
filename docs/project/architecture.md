# 共用範本系統架構

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

說明保留的技術與請求邊界，適用 Web、Server 及部署。清洗範圍見 [專案概覽]。

## 技術選用

| 元件 | 技術與責任 |
| --- | --- |
| Web | Next.js、React、TypeScript、Tailwind、next-intl、Redux Toolkit、axios |
| Server | Node.js、Express、TypeScript、Zod 請求驗證 |
| 資料庫 | Prisma 唯一 ORM、MySQL 8.4、既有 MariaDB Adapter |
| Redis | Redis 8 與共用 Client，選用；不預設限流、快取或 Session |
| 部署 | Docker Compose、Nginx、既有憑證及健康檢查機制 |

精確版本以 package.json／lockfile 為準。保留既有分層，不引入新框架。

## 請求路徑

Development：Web 9994，/api/* 經 Next.js 轉送 Server 9995；Server /health 直接查詢。Production：Nginx 將 /api/* 送往 Server 3001，其餘送 Web 3000，同源對外。

移除全站 AppShell 與舊業務路由；保留首頁、範本頁與 /maintenance 人員管理。Header／Menu 作為元件保留，不提供既定後台導航。

## 身分驗證

依 [授權規格] 驗證 access JWT 並查最新帳號狀態與角色；不再依賴公司、LINE 或 refresh 底帳。不提供登入與換票端點；前端只保留擴充介面。

## 啟動與關閉

MySQL 沿用既有啟動驗證及共用 Client。Redis 未啟用時不要求 REDIS_URL、不連線、不阻擋 HTTP；新專案明確接入才啟用，連線錯誤與釋放依 Redis 規範。移除報修排程載入及啟停接線。Server 關閉總期限仍為 10 秒。

[專案概覽]: ./overview.md
[授權規格]: ../modules/access-auth/overview.md
