# 正式 Docker 操作手冊

> **文件狀態：草稿。** 2026-11-18 依本聊天已確認的清洗決策修訂，待工程師核准。本文描述清洗後目標；程式、設定與資料庫尚未依本文變更。

供經另行授權的正式部署與開發機映像檢查使用；本輪只改文件，不執行下列命令。

## 執行前

依 [部署規範] 準備新專案環境檔、MySQL、Log、網域與憑證；不得直接連既有售服庫。Redis 未啟用不阻擋 server。

## 開發機映像檢查

從根目錄執行：

~~~powershell
docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml config --quiet
docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml up -d --build web server mysql
~~~

第二條僅為經授權的開發機檢查，不啟動 nginx／certbot，也不建立角色／帳號。Redis 由新專案另行選用。核對 web／server health 及安全 Log，不輸出完整環境。

## 正式發布與停止

正式站先完成新專案資料初始化及憑證準備，確認 HTTP 驗證入口可達，再依授權啟動正式服務；不能將上方命令當成完整上線。停止保留資料 volume，不順手 down --volumes 或 reset。

[部署規範]: ../project/deployment.md
