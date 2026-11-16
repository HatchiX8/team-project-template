# LINE 售服系統部署規範

> 說明 LINE 售服系統的部署單位、首次上線準備、發布流程、版本規則與回滾方式，讓系統管理員可依序部署與還原正式環境。
>
> **文件狀態：已核准。** 已依 2026-10-29 工程師指示，將開發機正式 Compose 測試改為可啟動 `web`、`server`、`mysql`、`redis`，且不啟動 `nginx` 與 `certbot`。2026-11-04 Compose 代換清單加入 `NEXT_PUBLIC_LINE_ADD_FRIEND_URL`，同日工程師核准。

## 適用範圍

適用於 LINE 售服系統的 Production 環境，以及工程師開發機對正式編排檔的測試。正式主機為 Windows，以 Docker Desktop 執行所有服務。部署架構、自動重啟與備份原則見[系統架構]；環境變數與 Secret 管理見[環境設定]；Migration 規則見 [Migration 規範]。開發機測試的指令見[正式站 Docker 操作手冊][開發機映像煙霧測試]。

## 部署單位

所有服務以 Docker Compose 部署於同一台正式主機，映像檔在正式主機上建置。

| 服務 | Compose 名稱 | 來源 | 對外 Port | 資料保存 |
|---|---|---|---|---|
| Nginx | `nginx` | `nginx:1.30.6` | `80`、`443` | — |
| Web | `web` | 由 `apps/web` 建置 | 不對外 | — |
| Server | `server` | 由 `apps/server` 建置 | 不對外 | 附件綁定 `C:\ocs-data\uploads`；Log 綁定 `C:\ocs-data\logs` |
| MySQL | `mysql` | `mysql:8.4` | 不對外 | Docker 具名 volume |
| Redis | `redis` | `redis:8` | 不對外 | — |
| Certbot | `certbot` | `certbot/certbot:v5.8.0` | 不對外 | 憑證與驗證檔為 Docker 具名 volume，供 Nginx 讀取 |
| autoheal | `autoheal` | `willfarrell/autoheal:latest` | 不對外 | — |

- Port `80` 只用於 Let's Encrypt 憑證驗證與將 HTTP 轉址至 HTTPS，不提供其他內容。
- Web 與 Server 必須使用同一版本一起部署。
- Compose 服務名稱必須使用上表，不得另取名稱。
- 正式編排檔為根目錄 `docker-compose.prod.yml`，服務定義寫在同一檔，不另用 `include` 或 `deploy/` 目錄。
- 執行正式 Compose 時必須加上 `--env-file apps/server/.env.production` 與 `--env-file apps/web/.env.production`，用來代換 YAML 中的 `${MYSQL_PASSWORD}`、`${MYSQL_ROOT_PASSWORD}`、`${NEXT_PUBLIC_LIFF_ID}`、`${NEXT_PUBLIC_LINE_ADD_FRIEND_URL}`、`${SSL_DOMAIN}`；服務的 `env_file` 負責灌進容器。變數定義見[環境設定][環境設定-環境變數]。
- Nginx 設定檔位於 `nginx/default.conf`；正式 Compose 以唯讀方式掛載到容器 `/etc/nginx/conf.d/default.conf`。
- Let's Encrypt 憑證、驗證檔、附件與 Log 的保存位置以上表為準；禁止放在 Repository 目錄。
- Let's Encrypt 換證時網站保持服務；Certbot 把驗證檔放到與 Nginx 共用的目錄。
- `willfarrell/autoheal:latest`：該映像沒有比 `1.2.0` 更新的版號標籤，故鎖在 `latest`。
- 正式發布的映像檔必須在正式主機上建置。工程師開發機僅可依[開發機映像煙霧測試]對 `web`、`server`、`mysql`、`redis` 執行 `config`、`build` 與 `up`；不得啟動 `nginx`、`certbot`，也不得把開發機當成正式站，或以此取代[首次上線準備]與[發布流程]。

## 開發機映像煙霧測試

2026-10-29 工程師確認：正式編排檔仍只供正式站啟動完整服務。工程師開發機可以對 `docker-compose.prod.yml` 執行 `config`、`build`，以及只啟動 `web`、`server`、`mysql`、`redis` 的 `up`，用來確認正式映像能在本機建出並跑起這四個服務。這不是發布，也不取代[首次上線準備]或[發布流程]。

- 開發機只啟動 `web`、`server`、`mysql`、`redis`。不得啟動 `nginx`、`certbot` 及其餘正式服務；沒有網域時仍不啟動 Nginx 與 Certbot。
- 執行前若開發用 Compose 在跑，必須先執行 `docker compose -f docker-compose.dev.yml down`，禁止加上 `--volumes`。
- 測完不把正式 Compose 當日常開發環境；要繼續開發再把開發用 Compose 開回來。日常開發仍用開發用 Compose 與 `npm run dev`，Port 見[環境設定][環境設定-runtime-與-port]。
- 指令見[正式站 Docker 操作手冊][開發機映像煙霧測試]。

## 負責人與時間

- 由系統管理員（軟體組）執行部署。
- 部署應在非上班時間進行；允許停機數分鐘，不另行公告。

## 首次上線準備

以下項目只在第一次上線時執行：

1. 確認正式主機可連線至 GitHub、npm（`registry.npmjs.org`）與 Docker Hub。GitHub 已確認可連線。
2. 確認 Docker Desktop 已安裝，且具備公司使用授權。
3. 在 Docker Desktop 設定中開啟「登入 Windows 時自動啟動」。
4. 建立專用的部署帳號，設定 Windows 開機後自動登入該帳號，並關閉睡眠與休眠；否則主機重新開機後，Docker Desktop 不會啟動，系統會停止服務。自動登入會讓能實際接觸主機的人直接操作，主機必須放在有門禁的機房。
5. 將 Windows Update 自動重新開機的時段設在非上班時間。
6. 在 GitHub 為本 Repository 建立唯讀 Deploy Key，於正式主機 `git clone` 原始碼。
7. 將網域的 DNS 指向正式主機的對外 IP。
8. 防火牆只開放 `80` 與 `443`。
9. 建立 `apps/server/.env.production` 與 `apps/web/.env.production`，檔案權限只開放給部署帳號，變數見[環境設定][環境設定-環境變數]。
10. 建立正式主機目錄 `C:\ocs-data\logs` 與 `C:\ocs-data\uploads`。
11. 取得 Let's Encrypt 憑證；換證時網站保持服務，自動續期由 Compose 的 `certbot` 服務執行。
12. 在 LINE Developers 後台，將正式官方帳號的 Webhook URL、LINE Login Callback URL 與 LIFF Endpoint URL 設為正式網域。
13. 設定 MySQL 每日自動備份，保留 30 天。
14. 依[發布流程]執行第一次部署。

## 發布流程

### 發布前

- 要發布的變更必須已合併至 `main`，並符合[測試規範]的通過條件。
- 發布前確認舊版能否在變更後的資料庫正常讀寫，並評估資料變更影響；不得僅以新增／刪除資料表或欄位判定。若不相容，須事先指定修復或備份還原方案，並在 PR 說明資料損失風險；未確認前不得視為可安全回滾。詳見[回滾]。
- 依[團隊版本與發布規範]確認要部署的 tag 及其對應程式碼；版本建立、重試與回滾規則不在本文件重複定義。
- 先完成可提前進行的版本取得、環境檔準備與映像檔建置，再進入維護停機。維護期間須停止外部寫入與背景排程，包含可能寫入的 Webhook 與已在執行的工作；確認停止後才備份或異動資料庫。

### 部署步驟

在正式主機的 Repository 根目錄以 PowerShell 執行；以下版本號僅為示例，須換成本次發布的 tag：

1. 取得要部署的版本，並確認正式環境檔已就位：

   ```powershell
   git fetch --tags
   git checkout v2026.10.06
   ```

2. 建置映像檔，尚不切換正在服務的版本：

   ```powershell
   docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml build
   ```

3. 進入維護停機，停止外部寫入及背景排程，確認進行中的寫入已停止；維護期間不得因自動重啟提前恢復寫入。
4. 備份資料庫並確認備份完成，不等待每日自動備份。保持停止寫入，直到異動與結果確認完成。
5. 套用 Migration；失敗時保持維護狀態，依事先確認的修復或還原方案處理，不繼續切換新版：

   ```powershell
   docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml run --rm server npx prisma migrate deploy
   ```

6. 啟動新版服務，仍保持外部寫入受限與背景排程暫停：

   ```powershell
   docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml up -d
   ```

7. 確認部署結果：執行 `docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml ps`，確認 Web 與 Server 為 `healthy`；維持一般使用者的維護限制，由部署人員受控地以手機從正式官方帳號實際操作一次回報流程。
8. 確認結果後恢復對外服務與背景排程，依[部署紀錄]記錄實際版本與結果；未通過時保持維護狀態，依[回滾]處理。

- 環境檔必須在第 2 步之前就位。正式 Compose 指令必須帶兩個 `--env-file`，見[部署單位][部署規範-部署單位]。`NEXT_PUBLIC_` 開頭的變數在建置時寫入 Web，修改後必須重新建置才會生效。
- 維護限制、受控驗證與排程暫停須由部署設定及程式配合；上述 `up -d` 指令本身不代表這些控制已存在，限制見[目前限制]。
- 禁止在正式環境使用 `prisma migrate dev` 或 `prisma db push`。

## 版本規則

本專案採用[團隊版本與發布規範]，採用決策與適用邊界見[Git 分支與提交規則]。版本格式、tag、重試、回滾版本及 GitHub Release 發布說明以該來源維護。

本專案 Web 與 Server 必須使用同一版本一起部署；具體操作依本文件執行。

## 部署紀錄

本專案將每次部署、重試與回滾的紀錄集中於 GitHub 該次部署作業所屬 PR 的說明，引用目標 tag 與對應 GitHub Release。記錄操作時間、目標 tag、成功／失敗／回滾結果，以及確認後的實際線上版本；未能確認或部分完成時如實記錄，不以最新 tag 推定。回滾的目標須記為實際使用的舊版 tag，保留同一作業先前的失敗與重試紀錄。

## 回滾

### 回滾條件

部署後發生下列任一情況時，維持或重新進入維護停機，依下方相容性判斷及事先指定的方案處理；可回滾程式時使用先前版本 tag：

- Web 或 Server 無法達到 `healthy` 狀態。
- 主要流程（綁定、回報、接單、結案）無法使用。

### 資料庫處理

Prisma 不支援反向執行 Migration；回滾時依舊版的讀寫相容性與資料變更影響判斷，不以「只新增欄位」直接推定安全。

| 判斷結果 | 處理方式 | 資料風險 |
| --- | --- | --- |
| 已確認舊版可在變更後的資料庫正常讀寫 | 可只回滾程式，保留資料庫現況 | 仍須確認本次資料變更的影響，不一律標示為無風險 |
| 舊版與變更後的資料庫不相容 | 執行發布前指定的修復或備份還原方案；確認相容後才啟動對應版本 | 還原備份會失去備份時間點之後的資料，包含驗證期間產生的寫入；依方案說明風險 |
| 相容性或資料影響尚未確認 | 保持維護狀態，先確認處理方案 | 不得假定安全並直接啟動舊版 |

### 回滾步驟

在正式主機的 Repository 根目錄操作：

1. 維持或重新進入維護停機，停止外部寫入、背景排程及進行中的寫入；確認停止後才還原或修復資料庫。
2. 依[資料庫處理]執行事先指定的方案；僅回滾程式時保留資料庫現況，需要還原或修復時先完成並確認結果。
3. 執行程式回滾時切回先前版本 tag，重新建置並啟動，仍保持維護限制與排程暫停：

   ```powershell
   git checkout <上一版 tag>
   docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml build
   docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml up -d
   ```

4. 依[部署步驟]第 7 步受控確認結果，通過後才恢復對外服務與背景排程；失敗時維持維護狀態，回報尚未解除的問題。
5. 依[部署紀錄]留下回滾或修復結果，以及確認後的實際線上版本。

## 目前限制

以下項目尚未實作，須由 `角色：developer` 調整；完成前無法依本文件部署：

- Web 與 Server 的 Dockerfile 尚未建立。
- Web 與 Server 的健康檢查設定尚未建立；Server 已提供 `/health`，Web 尚未提供對應的檢查方式。
- 資料庫備份與還原的執行方式尚未建立。
- 維護停機、停止外部寫入與背景排程、受控驗證及恢復服務的具體機制與操作方式尚待實作及驗證；本次只更新文件，不代表可直接執行上述維護流程。

## 關聯文件

- [系統架構][系統架構-來源]
- [環境設定]
- [正式站 Docker 操作手冊]：正式主機日常指令，以及開發機正式 Compose 測試步驟。
- [測試規範][測試規範-來源]
- [開發指南]
- [Migration 規範]

[系統架構]: ./architecture.md#部署架構
[環境設定]: ./environments.md
[環境設定-runtime-與-port]: ./environments.md#runtime-與-port
[正式站 Docker 操作手冊]: ../runbooks/production-docker.md
[開發機映像煙霧測試]: ../runbooks/production-docker.md#開發機映像煙霧測試
[部署規範-部署單位]: #部署單位
[Migration 規範]: ../../apps/server/docs/migrations.md
[環境設定-環境變數]: ./environments.md#環境變數
[發布流程]: #發布流程
[測試規範]: ./testing.md#證據與通過條件
[回滾]: #回滾
[團隊版本與發布規範]: ../standards/versioning.md
[部署紀錄]: #部署紀錄
[目前限制]: #目前限制
[Git 分支與提交規則]: ./development.md#git-分支與提交規則
[資料庫處理]: #資料庫處理
[部署步驟]: #部署步驟
[系統架構-來源]: ./architecture.md
[測試規範-來源]: ./testing.md
[開發指南]: ./development.md
