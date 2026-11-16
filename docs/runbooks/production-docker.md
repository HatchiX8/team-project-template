# 正式站 Docker 操作手冊

> 說明 LINE 售服系統在地端正式主機上的日常啟停、狀態、log 與環境檔重啟操作，以及與本機 Compose 的差異；並記載開發機對正式編排檔可執行的測試。
>
> **文件狀態：已核准。** 已依 2026-10-29 工程師指示，將開發機正式 Compose 測試改為可啟動 `web`、`server`、`mysql`、`redis`，且不啟動 `nginx` 與 `certbot`。 

## 適用範圍

適用於公司機房的 Windows 正式主機日常操作，以及工程師開發機依 [開發機映像煙霧測試] 執行的 `config`、`build`，與只啟動 `web`、`server`、`mysql`、`redis` 的 `up`。編排檔為根目錄的 `docker-compose.prod.yml`，服務清單與路徑以 [部署單位][部署規範-部署單位] 為準。

本文件只記載日常指令與開發機正式 Compose 測試步驟。要包進 Docker 的服務、Compose 名稱、映像標籤、對外 Port、Nginx 設定路徑、資料保存與主機目錄以 [部署單位][部署規範-部署單位] 與 [首次上線準備][部署規範-首次上線準備] 為準。自動重啟與 volume 原則見 [系統架構][系統架構-部署架構] 與 [系統架構][系統架構-自動啟動與重啟]。本文件不重複那些細節，也不提供 Dockerfile 或 Nginx 設定內容。

日常啟停、狀態、log 與環境檔重啟只適用正式主機，不取代發布、回滾或首次上線準備。那些步驟以 [部署規範] 為準。開發機只依 [開發機映像煙霧測試] 啟動 `web`、`server`、`mysql`、`redis`，不得執行本文件地端主機日常操作的 `up` 或其他會啟動 `nginx`、`certbot` 的指令。環境變數與 Secret 見 [環境設定]；本機 MySQL／Redis 見 [本機操作手冊]。

## 本文件前提

下列項目須已就位，才可執行本文件的 Compose 指令：

- [部署規範][部署規範-目前限制] 所列的 Web／Server Dockerfile、正式用 Compose 與 Nginx 設定已存在。
- 正式環境檔已在主機上：`apps/server/.env.production`、`apps/web/.env.production`。變數內容與檔案權限見 [環境設定][環境設定-環境變數] 與 [部署規範][部署規範-首次上線準備]。
- [首次上線準備][部署規範-首次上線準備] 所列的正式主機目錄已建立。

未完成前不要執行本文件正式主機的 Compose 指令。[開發機映像煙霧測試] 的前提見該節；正式主機的網域、憑證與其餘首次上線項目仍不套用。

## 每次操作前

每次執行本文件指令前，確認：

- Docker Desktop 已啟動。
- 目前工作目錄為 Repository 根目錄。
- 正式 Compose 指令必須加上 `--env-file apps/server/.env.production` 與 `--env-file apps/web/.env.production`，用來代換 YAML 變數；見[環境設定][環境設定-環境變數]。

## 與本機 Compose 的差異

| 項目 | 本機開發 | 正式站 |
| --- | --- | --- |
| 編排檔 | [開發用 Compose] | 根目錄 `docker-compose.prod.yml` |
| 管理的服務 | 只啟動 MySQL 與 Redis | [部署單位][部署規範-部署單位] 列出的全部服務 |
| Web／Server | 以 `npm run dev` 在主機執行，不進 Compose | 以自建映像在 Compose 內執行 |
| Port | MySQL／Redis 綁定本機回送位址（目前為 `9997`／`9996`） | 只對外開放 [部署單位][部署規範-部署單位] 所列 Port；應用與資料庫 Port 不對外 |
| Redis 資料 | 具名 volume 與 AOF | 不保存；見 [系統架構][系統架構-部署架構] |
| MySQL／憑證／Log／附件 | 見本機 Compose 與本機操作手冊 | 見 [部署單位][部署規範-部署單位] 與 [系統架構][系統架構-部署架構] |
| Compose 名稱 | 本機為 `mysql`、`redis` | 見 [部署單位][部署規範-部署單位] |
| Nginx 設定 | 無 | 見 [部署單位][部署規範-部署單位] |
| 環境檔 | `.env.development` | `.env.production` |

禁止用 [開發用 Compose] 在正式主機啟動服務。工程師開發機對正式編排檔的例外只限 [開發機映像煙霧測試]；測完仍須回到上表的本機開發方式。

## 開發機映像煙霧測試

2026-10-29 工程師確認：允許在工程師開發機對 `docker-compose.prod.yml` 執行 `config`、`build`，以及只啟動 `web`、`server`、`mysql`、`redis` 的 `up`，用來確認正式映像能在本機建出並跑起這四個服務。這不是發布，也不把開發機當成正式主機。

執行本節前須已有 `apps/server/.env.production` 與 `apps/web/.env.production`，且滿足 [每次操作前] 的 Docker Desktop 與工作目錄要求。啟動 `server` 前須先建立 `C:\ocs-data\logs` 與 `C:\ocs-data\uploads`，與正式編排檔的綁定路徑相同。不套用 [本文件前提] 與 [首次上線準備][部署規範-首次上線準備] 的網域、Let's Encrypt 憑證與其餘正式主機項目。

在 Repository 根目錄以 PowerShell 依序執行：

1. 若開發用 Compose 正在執行，先停止並保留資料：

   ```powershell
   docker compose -f docker-compose.dev.yml down
   ```

   禁止加上 `--volumes` 或 `-v`。

2. 檢查正式編排檔能否解析：

   ```powershell
   docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml config
   ```

3. 建置正式映像：

   ```powershell
   docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml build
   ```

4. 只啟動 `web`、`server`、`mysql`、`redis`：

   ```powershell
   docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml up -d web server mysql redis
   ```

不得使用不帶服務名稱的 `up` 或 `up -d`，那會連 `nginx`、`certbot` 一起啟動。不得另行啟動 `nginx`、`certbot` 或其餘正式服務。沒有網域時不啟動 Nginx 與 Certbot。本節不執行 `prisma migrate deploy`，也不套用正式站的維護停機。若 MySQL 具名 volume 為空或尚未套用 schema，Server 可能無法達到 `healthy`；這不代替 [部署規範] 的發布流程。

正式編排檔沒有把 Web、Server、MySQL、Redis 的 Port 綁到開發機主機；本節不啟動 Nginx，因此也沒有 `80`／`443`。這項測試不提供與日常開發相同的本機 Port。

測完先停止正式 Compose 並保留資料，不要加 `--volumes` 或 `-v`：

```powershell
docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml down
```

測完不把正式 Compose 當日常開發環境。要繼續開發時，再啟動開發用 Compose，然後以根目錄 `npm run dev` 啟動 Web 與 Server：

```powershell
docker compose -f docker-compose.dev.yml up -d
```

日常開發 Port 為 Web `9994`、Server `9995`，見 [環境設定][環境設定-runtime-與-port]。

## 地端主機日常操作

執行本節指令前，確認已滿足 [本文件前提] 與 [每次操作前]。

發布新版本、套用 Migration、維護停機與回滾依 [部署規範][部署規範-發布流程] 與 [部署規範][部署規範-回滾] 執行，本節不重複那些步驟。正式環境禁止使用 `prisma migrate dev` 或 `prisma db push`，見 [部署規範][部署規範-發布流程]。

### 啟動既有服務

映像檔已建置、只要恢復已停止的服務時：

```powershell
docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml up -d
```

`up -d` 本身不代表維護限制、外部寫入或背景排程已正確控制；那些機制尚未實作，見 [部署規範][部署規範-目前限制]。

### 查看狀態

```powershell
docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml ps
```

目標狀態下 Web 與 Server 應為 `healthy`。探測路徑與 autoheal 範圍見 [系統架構][系統架構-自動啟動與重啟]。其他服務是否在跑，對照 [部署單位][部署規範-部署單位]。Compose 健康檢查與 Web 的 `/health` 尚未建立，見 [部署規範][部署規範-目前限制]。

未達預期時，先依 [查看 log] 排查。不要為排除狀態問題而對 `down` 加上 `--volumes` 或 `-v`，見 [停止並保留資料]。回滾依 [部署規範][部署規範-回滾]，本節不處理回滾。

### 查看 log

發生異常或自動重啟時不主動通知，事後從 log 查看，見 [系統架構][系統架構-備份與-log]。正式站有兩處紀錄：

1. 容器輸出，用 Compose `logs` 查看。
2. Server 應用 log，寫入掛載的 Log 目錄；路徑見 [部署單位][部署規範-部署單位]。容器重建後目錄內檔案仍應保留。

容器輸出：

```powershell
docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml logs
```

持續追蹤時加上 `-f`；只看最近列時加上 `--tail` 與筆數，例如 `--tail 200`。只看單一服務時再加該服務的 Compose 名稱，名稱見 [部署單位][部署規範-部署單位]。

### 修改環境檔後重啟

更換 Secret 或調整正式環境檔的時機與注意事項見 [環境設定][環境設定-secret-管理]，本節不重複那些規則。依變數種類分開處理：

1. 一般環境檔與 Secret（例如 LINE Token、`JWT_SECRET`）：改檔後須重建容器才會讀到新值，不要只用 `restart`。重建期間服務會短暫中斷：

   ```powershell
   docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml up -d --force-recreate
   ```

   這與「啟動既有服務」的 `up -d` 不同：這裡會重建容器以讀取新的環境檔。

2. 名稱以 `NEXT_PUBLIC_` 開頭的變數在建置時寫入 Web，只重建容器不會生效。修改後必須重新建置，依 [部署規範][部署規範-發布流程] 執行，不要只做本節操作。

### 停止並保留資料

```powershell
docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml down
```

此指令停止並移除本案容器與網路，並保留須持久保存的資料。須保留的資料種類見 [部署單位][部署規範-部署單位] 與 [系統架構][系統架構-部署架構]。這是整疊停止，不是 [部署規範] 的維護停機；發布、回滾或維護停機不要用這條指令。

禁止為一般停止加上 `--volumes` 或 `-v`；該選項會刪除 volume 及其中的資料。

重新啟動已停止的服務時，再執行 [啟動既有服務] 的 `up -d`。容器會重建，已掛載的 volume 資料仍在。

## 關聯文件

- [部署規範]：部署單位、首次上線準備、發布流程、回滾、目前限制，以及開發機正式 Compose 測試的部署邊界。
- [環境設定]：環境變數、Secret、Runtime 與日常開發 Port。
- [系統架構]：請求路徑、volume、自動重啟與備份原則。
- [本機操作手冊]：工程師本機的 MySQL／Redis 啟停，不適用正式站。
- [Migration 操作手冊]：Prisma Migration 操作步驟；正式站套用時機見部署規範。
- [開發用 Compose]：本機資料服務定義，不可用於正式站。

[部署規範]: ../project/deployment.md
[部署規範-部署單位]: ../project/deployment.md#部署單位
[部署規範-首次上線準備]: ../project/deployment.md#首次上線準備
[部署規範-發布流程]: ../project/deployment.md#發布流程
[部署規範-回滾]: ../project/deployment.md#回滾
[部署規範-目前限制]: ../project/deployment.md#目前限制
[環境設定]: ../project/environments.md
[環境設定-環境變數]: ../project/environments.md#環境變數
[環境設定-secret-管理]: ../project/environments.md#secret-管理
[環境設定-runtime-與-port]: ../project/environments.md#runtime-與-port
[開發機映像煙霧測試]: #開發機映像煙霧測試
[系統架構]: ../project/architecture.md
[系統架構-部署架構]: ../project/architecture.md#部署架構
[系統架構-自動啟動與重啟]: ../project/architecture.md#自動啟動與重啟
[系統架構-備份與-log]: ../project/architecture.md#備份與-log
[本機操作手冊]: ./local-development.md
[Migration 操作手冊]: ./migration.md
[開發用 Compose]: ../../docker-compose.dev.yml
[本文件前提]: #本文件前提
[每次操作前]: #每次操作前
[啟動既有服務]: #啟動既有服務
[查看 log]: #查看-log
[停止並保留資料]: #停止並保留資料
