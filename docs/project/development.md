# 共用範本開發指南

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

提供安裝與啟動順序，適用清洗後 Web／Server；不表示本輪已執行以下操作。

## 準備

使用 Git、Node.js 24.22.3、npm 11.19.1、Docker Desktop／Compose，版本以 package.json／.nvmrc 為準。從根目錄 npm ci，npm workspaces 統一安裝。

開案替換套件名稱、標題、庫名、帳號、網域及 Log 路徑，同步 workspace 指令與 lockfile，不因清洗升級技術。

## 環境與資料庫

1. 依 [環境設定] 從範例建立實際環境檔，已有檔案不覆寫。
2. 準備 DATABASE_URL、JWT_SECRET、TZ；Redis 選用，LINE／ngrok 不需要。
3. 設定 MYSQL_PASSWORD／MYSQL_ROOT_PASSWORD，執行 docker compose -f docker-compose.dev.yml up -d --wait，預設只啟動 MySQL。
4. 範本僅有 Schema，無初始 Migration／seed。新專案先確認模型，再依 [Migration 手冊] 建立自己的歷史及必要資料。
5. 本輪不執行上述 DB 操作；不得直接對既有售服庫套新 Schema、db push 或 reset。

## 啟動與檢查

npm run dev 同時啟動前後端；dev:web、dev:server 分別啟動。Web http://localhost:9994，Server http://localhost:9995/health，MySQL 必須可連線。

首頁與範例可瀏覽，人員 API 仍須有效 access JWT 及 admin。沒有登入／換票 API、帳號建立及首位管理員流程；新專案自行接入，不提供假帳號或預設 token。

npm run lint、npm run typecheck、npm run build 依變更執行；npm run openapi:generate 產生保留端點描述。正式測試另由 Tester 執行。

Ctrl+C 停止程序；docker compose -f docker-compose.dev.yml down 停止容器且保留 volume，不加 --volumes。

[環境設定]: ./environments.md
[Migration 手冊]: ../runbooks/migration.md
