# 本機 MySQL／Redis 與 Workbench 操作手冊

> 記錄工程師第一次建立本案 Docker 資料服務、設定密碼、連線 MySQL Workbench，以及後續啟停的步驟。
>
> **文件狀態：草稿。** 依本次實作與 2026-10-21 操作結果整理，待工程師確認；不代表完整開發環境已整備完成。

## 適用範圍

適用於 Windows 工程師本機的 MySQL／Redis 開發環境。所有 PowerShell 指令均在 Repository 根目錄執行；服務定義以 [開發用 Compose] 為準。

每位需要本機資料服務的隊友各自執行一次首次初始化。Compose 設定由 Git 共用，密碼、容器與資料各自保存，不需重新安裝本機 MySQL，也不用先在 Workbench 建立資料庫。

本流程不執行 Prisma Migration、不建立業務資料表，也不操作正式環境。完整前後端啟動與 LINE 憑證準備見 [開發指南] 與 [環境設定]。

## 目前本機連線位置

| 服務 | 本機位址／Port | 容器內 Port |
| --- | --- | --- |
| Web | `http://localhost:9994` | 本流程未建立 Web 容器 |
| Server | `http://localhost:9995` | 本流程未建立 Server 容器 |
| Redis | `127.0.0.1:9996` | `6379` |
| MySQL | `127.0.0.1:9997` | `3306` |

例如 Compose 的 `127.0.0.1:9997:3306` 表示「本機位址：本機 Port：容器內 Port」。Workbench 使用本機 Port `9997`，因此可與原本本機 `3306` 的 MySQL 並存。MySQL／Redis 只綁定本機回送位址。

上述為本次確認的開發配置；[開發指南]、[環境設定] 與 [前端環境設定] 仍有舊的 `3000`／`3001` 說明，需另行同步。本手冊不變更正式環境的 Port。

## 首次建立資料服務

### 1. 確認 Docker Desktop 可用

安裝並開啟 Docker Desktop，等待 Engine 啟動完成，再執行：

```powershell
docker info
```

若出現 Engine 通訊管道不存在、無法連線或權限錯誤，先處理 Docker Desktop 狀態；僅安裝 Docker CLI 不代表 Engine 已啟動。

### 2. 在同一個 PowerShell 視窗設定密碼

| 帳號 | 密碼變數 | 用途 |
| --- | --- | --- |
| `root` | `MYSQL_ROOT_PASSWORD` | 管理 MySQL、帳號與授權 |
| `official_customer_service` | `MYSQL_PASSWORD` | 讓 Server 與 Workbench 存取本案資料庫 |

建議設定不同密碼並自行保存。以下輸入不顯示內容，密碼不會作為明文寫入指令歷史；不要把真實密碼貼到聊天或提交至 Git。

```powershell
$env:MYSQL_ROOT_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host '設定 MySQL root 密碼' -AsSecureString)).Password
$env:MYSQL_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host '設定 MySQL 應用帳號密碼' -AsSecureString)).Password
```

這些變數只保存在目前 PowerShell 程序及其啟動的子程序環境，不會自動保存為 Server 的 `.env.development`。Compose 會把必要值提供給 MySQL 容器；有 Docker 管理權限的人仍可查看容器環境，輸入遮罩不代表密碼已加密儲存。

### 3. 建立並啟動容器

在剛才設定密碼的同一個視窗執行：

```powershell
docker compose -f docker-compose.dev.yml up -d --wait
docker compose -f docker-compose.dev.yml ps
```

首次執行會下載 MySQL 8.4／Redis 8 映像檔、建立容器與具名 volume，並初始化：

- 空的 `official_customer_service` MySQL 資料庫。
- `official_customer_service` 應用帳號及其對本案資料庫的權限。
- Redis，啟用 AOF 持久化。

確認 MySQL 與 Redis 都顯示 `healthy`。首次 MySQL 初始化需要時間；若指令失敗，先檢查容器狀態與錯誤，不要刪除 volume 重試。

MySQL 帳密與初始資料庫只在空 volume 首次初始化時建立。之後重啟容器或重新設定環境變數，不會自動修改既有 MySQL 帳號密碼。

## 在 MySQL Workbench 新增 Connection

Workbench 的 Connection 是連線設定，不會建立或啟動 MySQL。Docker 容器啟動後，也不會自動出現在 Workbench 首頁。

1. 開啟 Workbench，在首頁「MySQL Connections」旁按 `＋`。
2. 填入以下設定。
3. 按 `Test Connection`，使用第 2 步設定的應用帳號密碼。
4. 測試成功後按 `OK` 保存，再雙擊該 Connection 開啟。
5. 在左側 `Schemas` 查看 `official_customer_service`，必要時重新整理。

| 欄位 | 填寫內容 |
| --- | --- |
| Connection Name | 自訂，例如「售服系統開發」 |
| Connection Method | `Standard (TCP/IP)` |
| Hostname | `127.0.0.1` |
| Port | `9997` |
| Username | `official_customer_service` |
| Password | `MYSQL_PASSWORD` 對應的應用帳號密碼；不是 root 密碼 |
| Default Schema | `official_customer_service` |

可在 SQL 編輯器執行以下唯讀指令確認連線與時區：

```sql
SELECT DATABASE(), VERSION(), @@global.time_zone;
SHOW TABLES;
```

資料庫名稱應為 `official_customer_service`，MySQL 全域時區應為 `+08:00`。未執行 Migration 前沒有業務資料表是正常狀態。

## 後續開發與日常啟停

### 在新 PowerShell 視窗操作 Compose

關閉視窗後，先前的密碼環境變數不會保留。開新視窗後，依「在同一個 PowerShell 視窗設定密碼」重新輸入原本兩個密碼，再執行 Compose。這也適用於 `ps`、`logs`、`down` 等命令，因為 Compose 仍會解析檔案中的必填變數。

### 啟動、查看狀態與停止

```powershell
# 啟動既有服務，不會重新初始化已有資料的 volume
docker compose -f docker-compose.dev.yml up -d --wait

# 查看服務狀態
docker compose -f docker-compose.dev.yml ps

# 停止並移除容器及本案網路，保留具名 volume
docker compose -f docker-compose.dev.yml down
```

不要為一般停止或連線排錯加上 `--volumes`／`-v`；該選項會刪除本案具名 volume 及其中的資料。密碼錯誤時也不要以刪除資料的方式處理。

### 銜接 Server 環境檔

Server 的 `.env.development` 需另行依範例建立，並填入相同應用帳號密碼；下列僅為連線格式，`PASSWORD` 不是真實值：

```dotenv
DATABASE_URL="mysql://official_customer_service:PASSWORD@127.0.0.1:9997/official_customer_service"
REDIS_URL="redis://127.0.0.1:9996"
```

若密碼包含 URL 特殊字元，只有放入 `DATABASE_URL` 的密碼部分需做 percent-encoding；Compose 與 Workbench 仍使用原始密碼。其他必填值，包含 JWT 與測試用 LINE 憑證，依 [環境設定] 準備；資料服務健康不代表 Server 已可完整啟動。

Web／Server 仍透過 `npm run dev` 啟動；本 Compose 只管理 MySQL／Redis。資料表建立與 Prisma Migration 是後續獨立工作，不包含在本操作流程內。

## 已確認結果與限制

2026-10-21 的本機操作已確認：

- MySQL／Redis 容器皆為 `healthy`，本機映射分別為 `9997`／`9996`。
- 本機可連入 `127.0.0.1:9997`；容器內應用帳號可查詢本案資料庫，MySQL 為 8.4 系列，時區為 `+08:00`。
- 工程師已依上述設定在 Workbench 成功連線。

目前尚未驗證容器重建後的實際資料保留；具名 volume 與 Redis AOF 已配置，不將配置存在視為持久化驗證通過。測試環境獨立資料庫、Prisma 連線與 Migration 另行整備。

## 關聯文件

- [開發用 Compose]：實際服務、連接埠、健康檢查與 volume 配置。
- [開發指南]：套件安裝、前後端啟動與開發流程。
- [環境設定]：環境變數、Secret 與 LINE 測試帳號要求。
- [前端環境設定]：Web 環境檔與 API 代理。

[開發用 Compose]: ../../docker-compose.dev.yml
[開發指南]: ../project/development.md
[環境設定]: ../project/environments.md
[前端環境設定]: ../../apps/web/docs/setup/environment.md
