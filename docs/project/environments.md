# 共用範本環境設定

**文件狀態：待核准。**

說明 Development、Test、Production 的環境載入與目標，適用 Web、Server、Compose 及範例檔；範圍見 [專案概覽]。

## 載入與憑證

Server 依程序 NODE_ENV 載入 apps/server/.env.<環境>，未指定時為 development，系統變數優先。Web 沿用 Next.js 載入。範例可提交，實際 .env、密碼及 token 不提交；既有檔案只合併不覆寫。調整環境時確認目標資料庫、volume 與憑證，保留既有資料。

## 環境變數

| 位置 | 變數 | 用途 |
| --- | --- | --- |
| Server | NODE_ENV | development／test／production |
| Server | PORT | Development 9995；Production 3001 |
| Server | TZ | Asia/Taipei |
| Server | DATABASE_URL | MySQL 應用帳號，不用 root／遷移帳號 |
| Prisma Development | MIGRATION_DATABASE_URL | 新專案日後遷移專用連線 |
| Prisma Development | SHADOW_DATABASE_URL | 與應用庫獨立的 shadow 庫 |
| Server | JWT_SECRET | access JWT 驗證，必填，無預設密鑰 |
| Server／選用 | REDIS_URL | 明確啟用 Redis 才檢查，非預設啟動必要條件 |
| Server／選用 | LOG_DIR、LOG_LEVEL | 保留供日後檔案 Logger 接入，目前不會自行啟用檔案輸出 |
| Web Development | API_PROXY_TARGET | http://localhost:9995，不含 /api |
| Production Compose | MYSQL_PASSWORD、MYSQL_ROOT_PASSWORD | 空 volume 首次初始化 |
| Production Compose | SSL_DOMAIN | 新專案網域及憑證 |

新專案若需外部服務憑證、站台網址或檔案儲存設定，依實際用途加入環境變數並同步設定範例。

## 服務及選用能力

本機 Web 9994、Server 9995、MySQL 127.0.0.1:9997；選用 Redis 127.0.0.1:9996、DB 0，Test 用 DB 1 並隔離。MySQL 時區維持 +08:00，URL 密碼須 percent-encoding。

範例、Compose 與文件使用一致的新專案示意值；實際資料庫及應用／遷移帳號由開案設定，不修改既有 volume。Production 容器使用服務名稱連線。

Redis 未啟用不檢查 REDIS_URL、不連線、不依賴 healthcheck，預設 Compose 不啟動 redis。Client 與範例保留，由新專案明確接入；不新增沒有使用端的快取或限流。

[專案概覽]: ./overview.md
