# LINE 售服系統環境設定

> 說明 LINE 售服系統各環境的用途、環境變數、本機準備方式與 Secret 管理，讓開發與部署使用一致的設定。
>
> **文件狀態：已核准。** 2026-11-13 依工程師決策將 Node.js `engines` 由 `24.22.1` 更新為 `24.22.3`，同日工程師核准。先前版本：2026-11-04 依工程師決策新增 Web 環境變數 `NEXT_PUBLIC_LINE_ADD_FRIEND_URL`，同日工程師重新核准；已依 2026-10-29 工程師指示更新開發機正式 Compose 測試約定；限流上限設定規範與「尚未修改對應程式或環境範例」之說明仍適用。

## 適用範圍

適用於 LINE 售服系統的 `apps/web` 與 `apps/server`。部署步驟見[部署規範]；`DATABASE_URL` 與時區語意另見[資料庫規範]。

## 環境列表

| 環境        | 用途           | 執行位置     | LINE 官方帳號  |
| ----------- | -------------- | ------------ | -------------- |
| Development | 工程師本機開發 | 工程師電腦   | 測試用官方帳號 |
| Test        | 執行自動化測試 | 工程師電腦   | 不連線 LINE    |
| Production  | 正式服務       | 公司機房主機 | 正式官方帳號   |

- 不另設測試主機；上線前在本機確認。
- Development 不得使用正式官方帳號，避免測試推播送到真實客戶並消耗訊息額度。
- 完整 Development 環境必須先準備測試用 LINE 官方帳號、Messaging API／LINE Login 憑證與 LIFF 設定，填妥必填環境變數後才啟動；即使當次不測試 LINE 功能也不省略憑證。HTTPS 通道僅在測試 LINE 整合時啟用。
- 測試用官方帳號由每位工程師各自申請，不共用：一個 Channel 只能設定一組 Webhook URL，而每位工程師的 HTTPS 通道網址不同。
- Test 必須使用獨立的測試資料庫，不得指向開發或正式資料庫；自動化測試不得呼叫真實 LINE API。
- Test 的 LINE 相關必填值使用測試用假值，對外呼叫以 Mock 取代，依[測試規範]處理，不使用 Development 或 Production 的真實憑證。

每個 App 各自保存三種環境範例 `apps/<app>/.env.<環境>.example`，不在 Monorepo 根目錄共用環境檔。

## Runtime 與 Port

| 項目    | 設定                                                                                        |
| ------- | ------------------------------------------------------------------------------------------- |
| Node.js | 24 LTS（Web、Server 與 Docker 映像檔統一使用）；目前 repository 的 `engines` 鎖定 `24.22.3` |
| Web     | Next.js；正式服務 Port `3000`                                                               |
| Server  | Express；正式服務 Port `3001`                                                               |
| MySQL   | 8.4 LTS                                                                                     |
| Redis   | 8                                                                                           |

Development 使用以下本機 Port；MySQL／Redis 為 Docker 映射到 Windows 的 Port，容器內服務 Port 維持原值：

| 服務   | Development 本機位址    | 容器內 Port |
| ------ | ----------------------- | ----------- |
| Web    | `http://localhost:9994` | 本機執行    |
| Server | `http://localhost:9995` | 本機執行    |
| Redis  | `127.0.0.1:9996`        | `6379`      |
| MySQL  | `127.0.0.1:9997`        | `3306`      |

正式環境只對外開放 80 與 443（80 只用於憑證驗證與轉址至 HTTPS），由 Nginx 依路徑分流至 Web 與 Server；3000 與 3001 不對外開放。

日常開發必須使用上表的 Development Port，以及 [開發用 Docker Compose] 與根目錄 `npm run dev`。工程師開發機對正式編排檔可依[正式站 Docker 操作手冊][開發機映像煙霧測試]對 `web`、`server`、`mysql`、`redis` 執行 `config`、`build` 與 `up`，不得啟動 `nginx` 與 `certbot`。

## 時區

資料庫儲存本地時間，所有環境必須統一使用 `Asia/Taipei`：

- Server 容器設定 `TZ=Asia/Taipei`。
- MySQL 設定 `time_zone='+08:00'`。
- 正式主機與工程師本機的系統時區設為台北時間。

## 環境變數

### Server

| 變數                        | 用途                                                                                          | 可公開 | 必填                          | 預設值                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------- | ------ | ----------------------------- | ------------------------------------------------------------- |
| `NODE_ENV`                  | 識別 Development、Test 或 Production                                                          | 是     | 否                            | `development`                                                 |
| `PORT`                      | Express HTTP Port                                                                             | 是     | 否                            | Development `9995`；Test／Production `3001`（可由環境檔覆寫） |
| `DATABASE_URL`              | Server 應用的 Prisma／MySQL 連線字串（`mysql://...`）；Test／Production Prisma CLI 維持原設定 | 否     | 是                            | —                                                             |
| `MIGRATION_DATABASE_URL`    | Development 遷移目標庫連線，使用專用遷移帳號；Prisma config 已接線                            | 否     | 僅 Development 執行 Migration | —                                                             |
| `SHADOW_DATABASE_URL`       | Development 專用 shadow database 連線；Prisma config 已接線                                   | 否     | 僅 Development 執行 Migration | —                                                             |
| `REDIS_URL`                 | Redis 連線字串（`redis://...`）                                                               | 否     | 是                            | —                                                             |
| `RATE_LIMIT_MAX_REQUESTS`   | 同一使用者或未登入 IP 在每分鐘窗內的全路由合併請求上限；須為正整數                            | 是     | 否                            | `20`                                                          |
| `JWT_SECRET`                | 簽發登入憑證的密鑰                                                                            | 否     | 是                            | —                                                             |
| `LINE_CHANNEL_SECRET`       | Messaging API：驗證 Webhook 簽章                                                              | 否     | 是                            | —                                                             |
| `LINE_CHANNEL_ACCESS_TOKEN` | Messaging API：推播通知                                                                       | 否     | 是                            | —                                                             |
| `LINE_LOGIN_CHANNEL_ID`     | LINE Login：驗證 LINE Login 與 LIFF 身分                                                      | 是     | 是                            | —                                                             |
| `LINE_LOGIN_CHANNEL_SECRET` | LINE Login：換取使用者身分                                                                    | 否     | 是                            | —                                                             |
| `LINE_LIFF_ID`              | LIFF App ID，Server 用來組成圖文選單連結；必須與 Web 的 `NEXT_PUBLIC_LIFF_ID` 相同            | 是     | 是                            | —                                                             |
| `APP_BASE_URL`              | 網站對外網址，用於登入回呼與通知卡片連結                                                      | 是     | 是                            | —                                                             |
| `UPLOAD_DIR`                | 附件存放目錄                                                                                  | 是     | 否                            | `public`                                                      |
| `LOG_DIR`                   | Log 存放目錄                                                                                  | 是     | 否                            | `logs`                                                        |
| `LOG_LEVEL`                 | Log 最低等級                                                                                  | 是     | 否                            | Production `info`，其他 `debug`                               |
| `TZ`                        | 時區                                                                                          | 是     | 是                            | `Asia/Taipei`                                                 |
| `MYSQL_PASSWORD`            | Production Compose 啟動 MySQL 應用帳號的密碼；必須與 `DATABASE_URL` 中的密碼一致              | 否     | 僅 Production Compose         | —                                                             |
| `MYSQL_ROOT_PASSWORD`       | Production Compose 啟動 MySQL root 的密碼                                                     | 否     | 僅 Production Compose         | —                                                             |
| `SSL_DOMAIN`                | 正式網域的 host（不含 `https://`）；Production Compose／Nginx 憑證路徑。須與 `APP_BASE_URL` 的 host、Let's Encrypt 申請網域相同 | 是     | 僅 Production Compose         | —                                                             |

### API 限流上限

- Server 使用 `RATE_LIMIT_MAX_REQUESTS` 設定每個固定分鐘窗的合併請求上限；未提供時使用 `20`。已登入依使用者、未登入依 IP，所有路由共用該額度。計數與超限紀錄的主要業務規則見 [accessRecords 資料規則][access-records-rules]。
- 成功、錯誤及超限後被拒絕的請求均納入計數，不能因錯誤回應而扣回次數。正好等於上限時仍未超限，超過上限才回 `429`。
- 已提供的值須為正整數；空值、`0`、負數、小數或非數字均屬錯誤設定，不得靜默回退為預設值。Server 應在啟動時檢查並拒絕錯誤設定。
- 調整上限時，修改對應 Server 環境檔或執行環境變數，依既有載入優先序生效；之後須重啟 Server 程序／容器，不提供執行期間自動重載。所有 Server 程序應使用相同設定。
- 此為已確認的待實作設定約定；本次未修改共用載入器、限流程式或三份 `.env.*.example`，不能以本節判定設定已接線。後續 Developer 工作須依下方「新增變數」規則同步實作與範例。

### Web

| 變數                  | 用途                                       | 可公開 | 必填           | 預設值                  |
| --------------------- | ------------------------------------------ | ------ | -------------- | ----------------------- |
| `NODE_ENV`            | 識別 Development、Test 或 Production       | 是     | 是             | —                       |
| `NEXT_PUBLIC_LIFF_ID` | LIFF App ID                                | 是     | 是             | —                       |
| `NEXT_PUBLIC_LINE_ADD_FRIEND_URL` | 加入官方帳號好友的網址              | 是     | 是             | —                       |
| `API_PROXY_TARGET`    | Development 將 `/api` 轉送至 Server 的位址 | 是     | 僅 Development | `http://localhost:9995` |

- Web 一律以相對路徑 `/api/...` 呼叫 API，不設定 API 網址。Production 由 Nginx 分流，Development 由 Next.js 轉送，兩者行為一致，不需處理跨網域。
- 名稱以 `NEXT_PUBLIC_` 開頭的變數會暴露至瀏覽器，不得存放 Token、密碼、Secret 或其他機密。
- `NEXT_PUBLIC_LINE_ADD_FRIEND_URL` 的格式為 `https://line.me/R/ti/p/<Bot basic ID>`，Bot basic ID 以 `@` 開頭。每個環境各自設定：Development 填工程師自己的測試用官方帳號，Production 填正式官方帳號，Test 填假值。

### 新增變數

新增變數時，必須同步更新：

1. 該 App 三種 `.env.*.example`。
2. 本文件的變數表（用途、可公開、必填、預設值）。
3. 實際使用端的必填變數檢查：Server 啟動所需變數由 Server 檢查；Development 遷移專用的 `MIGRATION_DATABASE_URL` 與 `SHADOW_DATABASE_URL` 僅由對應 Prisma CLI 流程檢查，不列入一般 Server 啟動必填，也不擴張為 Test／Production 必填。`MYSQL_PASSWORD`、`MYSQL_ROOT_PASSWORD` 與 `SSL_DOMAIN` 僅供 Production Compose，不列入 Server 啟動必填，也不列入 Development／Test 範例。

範例檔不得填入真實 Secret。

## 載入方式

- Server 啟動時以 `dotenv` 載入 `.env.${NODE_ENV}`；已由 Docker 或系統提供的變數不會被覆蓋。
- Server 啟動時檢查所有必填變數，缺少時停止啟動並列出缺少的變數名稱。
- Web 依 Next.js 規則自動載入 `apps/web` 下對應環境的檔案。
- Production 不在 Monorepo 根目錄另放共用 `.env`。
- Docker Compose 服務的 `env_file` 把 `apps/server/.env.production` 灌進 Server 容器、把 `apps/web/.env.production` 灌進 Web 容器。
- 代換 Compose YAML 的 `${MYSQL_PASSWORD}`、`${MYSQL_ROOT_PASSWORD}`、`${NEXT_PUBLIC_LIFF_ID}`、`${NEXT_PUBLIC_LINE_ADD_FRIEND_URL}`、`${SSL_DOMAIN}` 時，指令必須加上 `--env-file apps/server/.env.production` 與 `--env-file apps/web/.env.production`。操作指令見[部署規範]與[正式站 Docker 操作手冊]。

## 建立本機環境

### 環境檔

在 repository 根目錄執行；僅在環境檔不存在時複製範例，之後填入實際值。檔案已存在時，保留內容並手動補入缺少的變數，不以範例覆寫既有憑證：

```powershell
if (-not (Test-Path -LiteralPath 'apps\web\.env.development')) {
  Copy-Item -LiteralPath 'apps\web\.env.development.example' -Destination 'apps\web\.env.development'
}
if (-not (Test-Path -LiteralPath 'apps\server\.env.development')) {
  Copy-Item -LiteralPath 'apps\server\.env.development.example' -Destination 'apps\server\.env.development'
}
```

Test 環境將檔名中的 `development` 改成 `test`。實際 `.env` 檔由 `.gitignore` 排除，不得提交至 Git。

若本機已保存遷移帳號的隨機憑證，補齊 Server 其他必要變數時須保留兩個遷移 URL。環境範例有列出變數，不代表本機已填妥全部值。

### MySQL 與 Redis

已提供 [開發用 Docker Compose] 啟動 MySQL 與 Redis，版本與正式環境相同，不需另行安裝。啟動與健康狀態由每位工程師在自己的本機確認；檔案存在不代表服務已啟動。

### 開發機正式 Compose 煙霧測試

2026-10-29 工程師確認：允許在工程師開發機對 `docker-compose.prod.yml` 執行 `config`、`build`，以及只啟動 `web`、`server`、`mysql`、`redis` 的 `up`，用來確認正式映像能在本機建出並跑起這四個服務。操作步驟見[正式站 Docker 操作手冊][開發機映像煙霧測試]。

- 開發機只啟動 `web`、`server`、`mysql`、`redis`。不得啟動 `nginx`、`certbot`；沒有網域時仍不啟動 Nginx 與 Certbot。
- 執行前若開發用 Compose 在跑，必須先執行 `docker compose -f docker-compose.dev.yml down`，禁止加上 `--volumes`。
- 測完不把正式 Compose 當日常開發環境；要繼續開發再把開發用 Compose 開回來。
- 日常開發仍用 [開發用 Docker Compose] 與根目錄 `npm run dev`；Web 為 `http://localhost:9994`，Server 為 `http://localhost:9995`。

### Development 遷移與 shadow database 連線

2026-10-22 工程師確認以下配置，僅適用 Development；名稱、帳號及權限範圍的主要規範見 [資料庫規範]。

| 變數                     | 本機目標                                          | 帳號                        | 用途                             |
| ------------------------ | ------------------------------------------------- | --------------------------- | -------------------------------- |
| `DATABASE_URL`           | `127.0.0.1:9997/official_customer_service`        | `official_customer_service` | Server 應用連線                  |
| `MIGRATION_DATABASE_URL` | `127.0.0.1:9997/official_customer_service`        | `ocs_migrator`              | 開發遷移目標                     |
| `SHADOW_DATABASE_URL`    | `127.0.0.1:9997/official_customer_service_shadow` | `ocs_migrator`              | 專用 shadow 庫，不得存放業務資料 |

三個 URL 保存在本機 `apps/server/.env.development`，不提交真實密碼或完整憑證。表中的目標為主機、Port 與庫名，並非完整連線 URL；組成 `mysql://帳號:密碼@主機:Port/庫名` 時，密碼部分須 percent-encoding。

遷移帳號的權限僅限開發庫與專用 shadow 庫所需操作，不授予全域或其他庫權限；已確認的 SQL 權限清單、單一來源 IP 限制與隨機密碼方式統一見 [資料庫規範]。Server 保留應用帳號，不共用遷移帳號。

Development 的 Prisma CLI 已由 `apps/server/prisma.config.ts` 將 `datasource.url` 接到 `MIGRATION_DATABASE_URL`、`datasource.shadowDatabaseUrl` 接到 `SHADOW_DATABASE_URL`，並檢查這兩個必要變數；Server 仍使用 `DATABASE_URL`。config 與環境範例已完成接線，各工程師仍須自行建庫、建立帳號、授權與填入實際值；步驟及本機 B 任務紀錄見 [Migration 操作手冊]。本節的 Development 決策不改 Test 設定；Production 的庫名與帳號見[Production 資料庫與 Redis 連線]。

### Production 資料庫與 Redis 連線

2026-10-27 工程師確認：Production 資料庫名稱與應用帳號與 Development 相同，均為 `official_customer_service`。不建立開發用遷移帳號 `ocs_migrator`。密碼只放在正式主機的 `apps/server/.env.production`，不進 Git。

| 變數           | 容器內目標                             | 帳號                        | 用途                                |
| -------------- | -------------------------------------- | --------------------------- | ----------------------------------- |
| `DATABASE_URL` | `mysql:3306/official_customer_service` | `official_customer_service` | Server 應用與 Production Prisma CLI |
| `REDIS_URL`    | `redis:6379`                           | 依環境檔                    | Redis                               |

- 表中的目標為 Compose 服務名稱、Port 與庫名，並非完整連線 URL；組成 `mysql://帳號:密碼@主機:Port/庫名` 時，密碼部分須 percent-encoding。Compose 服務名稱以[部署規範][部署規範-部署單位]為準，Production 的 `DATABASE_URL` 主機為 `mysql`、`REDIS_URL` 主機為 `redis`。
- Compose 啟動 MySQL 時，資料庫名稱與應用帳號設為 `official_customer_service`；`MYSQL_PASSWORD` 必須與 `DATABASE_URL` 中的密碼一致。
- `MYSQL_PASSWORD` 與 `MYSQL_ROOT_PASSWORD` 放在同一份 `apps/server/.env.production`，只傳給 MySQL 容器，不把 LINE Token 或 `JWT_SECRET` 傳進 MySQL。

### LINE 測試帳號與 HTTPS 通道

帳號與憑證須在完整 Development 環境啟動前準備；測試 LINE Webhook、LINE Login 與 LIFF 整合時，再透過 HTTPS 通道工具（例如 ngrok 或 Cloudflare Tunnel）提供 HTTPS 公開網址：

1. 自行申請測試用 LINE 官方帳號，取得 Messaging API 與 LINE Login 兩個 Channel 的憑證，填入本機 `.env.development`。
2. 測試 LINE 整合時，啟動 HTTPS 通道指向開發用 Web（`9994`）；`/api` 由 Next.js 轉送至 Server，只需一條通道。
3. 將通道網址填入 `APP_BASE_URL`，並在 LINE Developers 後台設定 Webhook URL、LINE Login Callback URL 與 LIFF Endpoint URL。
4. 通道網址變更時（例如免費方案重新啟動），須重新執行步驟 3。

## Secret 管理

| 環境        | 保存位置                                               | 保管人               |
| ----------- | ------------------------------------------------------ | -------------------- |
| Development | 工程師本機的實際 `.env` 檔                             | 工程師本人           |
| Test        | 測試用值，不使用真實憑證                               | —                    |
| Production  | 正式主機上的 `.env.production`，由 Docker Compose 讀取 | 系統管理員（軟體組） |

- Repository 只提交 `.env.*.example`，不得包含真實憑證。
- Production 環境檔權限只開放給部署帳號。
- 更換 LINE Token 或 `JWT_SECRET` 時，由系統管理員修改正式主機上的環境檔並重啟容器。更換 `JWT_SECRET` 會使所有使用者需重新登入。
- Production 範例中的網址與值只作為 placeholder。

## 已完成的接線

- Server 已以共用載入器使用 `dotenv`，依 `NODE_ENV` 載入環境檔並執行必要變數檢查；不覆蓋系統已有值。啟動所需的實際憑證仍由工程師填寫。
- Server 三份 `.env.*.example` 已提供應用所需變數；Development 另提供遷移與 shadow 專用 URL。Production 應用連線仍用 `DATABASE_URL`，庫名與帳號見[Production 資料庫與 Redis 連線]。這不代表任何本機已填妥完整環境。`apps/server/.env.production.example` 已列入 Compose 用的 `MYSQL_PASSWORD`、`MYSQL_ROOT_PASSWORD` 與 `SSL_DOMAIN`。
- Web 環境範例已使用 `NEXT_PUBLIC_LIFF_ID` 與 `API_PROXY_TARGET`，`next.config.ts` 已配置 Development 的 `/api` 轉送；Production 保留 Nginx 分流。
- 開發用 Compose 已提供；各本機仍須確認啟動與健康狀態。
- 根目錄及 App 的 Node.js `engines` 已鎖定 `24.22.3`。

## 目前限制

- `RATE_LIMIT_MAX_REQUESTS` 尚未加入 Server 設定載入／驗證、限流使用端及三份環境範例；須另行授權 Developer 實作，本次只同步文件。
- `.gitignore` 尚未排除附件目錄 `apps/server/public`（保留其中的 `README.md`）；須由 `角色：developer` 在另行授權的任務處理。
- `LINE_LIFF_ID` 尚未加入 Server 三份環境範例與必填檢查；須由 `角色：developer` 在實作圖文選單時處理。
- `NEXT_PUBLIC_LINE_ADD_FRIEND_URL` 尚未加入 Web 三份環境範例、`apps/web/Dockerfile` 與 `docker-compose.prod.yml`；須由 `角色：developer` 在實作好友檢查時處理。

## 關聯文件

- [系統架構]
- [部署規範]
- [正式站 Docker 操作手冊]
- [共用規範]
- [開發指南]
- [測試規範]
- [資料庫規範]

[部署規範]: ./deployment.md
[正式站 Docker 操作手冊]: ../runbooks/production-docker.md
[開發機映像煙霧測試]: ../runbooks/production-docker.md#開發機映像煙霧測試
[部署規範-部署單位]: ./deployment.md#部署單位
[資料庫規範]: ../../apps/server/docs/database.md
[測試規範]: ./testing.md
[系統架構]: ./architecture.md
[共用規範]: ./conventions.md
[開發指南]: ./development.md
[開發用 Docker Compose]: ../../docker-compose.dev.yml
[Migration 操作手冊]: ../runbooks/migration.md
[Production 資料庫與 Redis 連線]: #production-資料庫與-redis-連線
[access-records-rules]: ../modules/accessRecords/data-rules.md
