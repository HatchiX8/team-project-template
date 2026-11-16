# LINE 售服系統

提供客戶透過 LINE 進入網頁回報售後問題，讓內部人員集中受理、處理與追蹤案件，並管理公司、人員與售服專案。LINE 負責入口與通知，主要操作在網頁系統完成。

目前為專案初期建置版本，已建立前後端環境與共用 UI，業務功能持續開發中。本文件提供本機安裝與啟動摘要，詳細設定見[開發指南]與[環境設定]。

## 專案結構

| 路徑 | 用途 |
| --- | --- |
| `apps/web` | Next.js、React、TypeScript 與 Tailwind CSS 前端 |
| `apps/server` | Express、TypeScript 與 Prisma 後端 |
| `packages` | 跨 App 共用套件位置 |
| `docs` | 專案規範、模組與 API 文件 |

## 環境需求

- Git。
- Node.js `24.22.3`、npm `11.19.1`，版本以根目錄 `package.json` 與 `.nvmrc` 為準。
- Docker Desktop 與 Docker Compose，用於啟動 MySQL 8.4、Redis 8。
- 測試用 LINE 官方帳號、Messaging API／LINE Login 憑證及 LIFF App ID。
- 本機時區設為 `Asia/Taipei`；測試 LINE 整合時另需 HTTPS 通道。

## 安裝與啟動

以下指令使用 PowerShell，從 repository 根目錄執行。

### 1. 取得專案與安裝依賴

```powershell
git clone <repository-url> official-customer-service
cd official-customer-service
node --version
npm --version
npm ci
```

依賴使用 npm workspaces 統一安裝，不需在各 App 重複安裝。安裝成功不代表資料庫或 Prisma Client 已準備完成。

### 2. 設定環境變數

環境檔不存在時才複製範例，避免覆寫既有設定：

```powershell
if (-not (Test-Path -LiteralPath 'apps/web/.env.development')) {
  Copy-Item -LiteralPath 'apps/web/.env.development.example' -Destination 'apps/web/.env.development'
}
if (-not (Test-Path -LiteralPath 'apps/server/.env.development')) {
  Copy-Item -LiteralPath 'apps/server/.env.development.example' -Destination 'apps/server/.env.development'
}
```

依範例填入資料庫、Redis、JWT 與 LINE 必填值，Web 另填 `NEXT_PUBLIC_LIFF_ID` 與 `NEXT_PUBLIC_LINE_ADD_FRIEND_URL`。Server 啟動會檢查必填變數，即使當次不測試 LINE 功能也須準備測試憑證；設定方式見[環境設定]。實際 `.env` 檔不提交至 Git。

### 3. 啟動 MySQL 與 Redis

在目前 PowerShell 設定本機資料庫密碼，再啟動容器；下列密碼須替換為自己的值：

```powershell
$env:MYSQL_PASSWORD = 'replace-me-local-app-password'
$env:MYSQL_ROOT_PASSWORD = 'replace-me-local-root-password'
docker compose -f docker-compose.dev.yml up -d --wait
```

Server 的 `DATABASE_URL` 使用 `official_customer_service` 帳號與相同的 `MYSQL_PASSWORD`。PowerShell 變數不會自動填入 `.env.development`；URL 密碼含特殊字元時須進行 percent-encoding。

### 4. 準備資料庫與 Prisma Client

首次建立環境時，先依[Migration 操作手冊]建立專用 shadow database、遷移帳號與權限，並填妥 `MIGRATION_DATABASE_URL`、`SHADOW_DATABASE_URL`。完成後套用既有 Migration 並產生 Client：

```powershell
cd apps/server
npx prisma migrate dev
npx prisma generate
cd ../..
```

### 5. 啟動前後端

```powershell
npm run dev
```

- Web：`http://localhost:9994`
- Server 健康檢查：`http://localhost:9995/health`，正常回傳 `{"status":"ok"}`。
- MySQL：`127.0.0.1:9997`；Redis：`127.0.0.1:9996`。

若只需啟動前端，可執行 `npm run dev:web`。停止開發程序按 `Ctrl+C`；停止資料庫容器使用 `docker compose -f docker-compose.dev.yml down`，不加 `--volumes` 以保留資料。

## 常用指令

| 指令 | 用途 |
| --- | --- |
| `npm run dev` | 同時啟動前後端 |
| `npm run dev:web` | 只啟動前端 |
| `npm run dev:server` | 只啟動後端 |
| `npm run typecheck` | TypeScript 型別檢查 |
| `npm run lint` | 程式碼規則檢查 |
| `npm run build` | 建置各 workspace |

## 相關文件

- [開發指南]：完整安裝步驟與日常開發操作。
- [環境設定]：環境變數、LINE 測試帳號與 HTTPS 通道。
- [Migration 操作手冊]：遷移帳號、shadow database 與資料庫遷移操作。
- [前端文件]、[後端文件]：各 App 的架構與使用方式。

[開發指南]: docs/project/development.md
[環境設定]: docs/project/environments.md
[Migration 操作手冊]: docs/runbooks/migration.md
[前端文件]: apps/web/docs/README.md
[後端文件]: apps/server/docs/README.md
