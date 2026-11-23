# 共用範本開發指南

**文件狀態：待核准。**

提供 Web／Server 安裝與啟動順序，環境準備結果依實際執行記錄確認。

## 準備

使用 Git、Node.js 24.22.3、npm 11.19.1、Docker Desktop／Compose，版本以 package.json／.nvmrc 為準。從根目錄 npm ci，npm workspaces 統一安裝。

開案替換套件名稱、標題、庫名、帳號、網域及 Log 路徑，同步 workspace 指令與 lockfile。技術版本調整依專案決策處理。

## 環境與資料庫

1. 依 [環境設定] 從範例建立實際環境檔，已有檔案不覆寫。
2. 準備 DATABASE_URL、JWT_SECRET、TZ；Redis 選用，LINE／ngrok 不需要。
3. 設定 MYSQL_PASSWORD／MYSQL_ROOT_PASSWORD，執行 docker compose -f docker-compose.dev.yml up -d --wait，預設只啟動 MySQL。
4. 範本僅有 Schema，無初始 Migration／seed。新專案先確認模型，再依 [Migration 規範] 建立自己的歷史及必要資料。
5. 對既有資料庫操作前，先確認備份、目標與遷移方案，再取得相應操作授權。

## 啟動與檢查

npm run dev 同時啟動前後端；dev:web、dev:server 分別啟動。Web http://localhost:9994，Server http://localhost:9995/health，MySQL 必須可連線。

首頁與範例可瀏覽，人員 API 仍須有效 access JWT 及 admin。沒有登入／換票 API、帳號建立及首位管理員流程；新專案自行接入，不提供假帳號或預設 token。

npm run lint、npm run typecheck、npm run build 依變更執行；npm run openapi:generate 產生保留端點描述。正式測試另由 Tester 執行。

Ctrl+C 停止程序；docker compose -f docker-compose.dev.yml down 停止容器且保留 volume，不加 --volumes。

[環境設定]: ./environments.md
[Migration 規範]: ../../apps/server/docs/migrations.md
