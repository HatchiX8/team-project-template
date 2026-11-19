# 共用範本部署規範

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

定義清洗後 Compose 目標，適用應用與部署服務。本輪不部署或操作資料庫。

## 保留編排

| 服務 | 目標 |
| --- | --- |
| web | Next.js，容器 3000，不直接對外 |
| server | Express，容器 3001，必須可連 MySQL |
| mysql | MySQL 8.4，具名 volume |
| redis | 選用，預設不啟動，server 不預設 depends_on redis |
| nginx | 同源代理與 HTTPS |
| certbot／autoheal | 沿用既有換證及健康檢查，不新增用途 |

根目錄 docker-compose.prod.yml 為正式編排，Web／Server 同版本發布。移除上傳掛載、UPLOAD_DIR、LINE 建置／執行參數與 ngrok；Log 掛載改用新專案路徑，清除 C:/ocs-data 假設，不搬移／刪除主機既有檔案。

YAML 代換使用 --env-file apps/server/.env.production 與 --env-file apps/web/.env.production，與服務 env_file 用途不同。密碼及 SSL_DOMAIN 依 [環境設定] 提供，避免公開含憑證 config。

## 網路及憑證

Nginx /api/* 至 server:3001，其餘至 web:3000，同源對外。沿用官方映像 template 掛載及 SSL_DOMAIN 代換、憑證驗證與轉址。

現有 HTTP 主機映射為 8880:80，與舊文件宣稱公開 80 不同；本輪不另改映射。新專案申請憑證前須確認外部 TCP 80 能到達驗證服務，不宣稱目前已可簽證；HTTPS 443 沿用。

## 發布與回滾

先確認設定、映像、健康檢查、Log、備份與新專案 Migration，再依授權發布。應用回退與資料庫回退分開，不得 reset、刪已套用歷史或清空 volume。

範本移除舊 Migration／seed，不提供售服既有庫升級路徑。新專案須先完成初始遷移與帳號初始化；不自動 migrate dev、db seed 或建立 admin。

開發機映像檢查只啟動 web、server、mysql，Redis 明確需要才選用；不啟動 nginx／certbot。操作見 [Docker 手冊]。

[環境設定]: ./environments.md
[Docker 手冊]: ../runbooks/production-docker.md

## 健康檢查接線

Web 檢查容器 3000 的首頁 /；Server 檢查容器 3001 的 /health。Web 沒有 /health 路由，不將 Server 的健康檢查網址套用到 Web。
