# LINE 售服系統開發指南

> 說明 LINE 售服系統的前置需求、從零啟動專案的步驟、常用指令與開發流程，讓新成員或移植環境時可依序建立可執行的開發環境。
>
> **文件狀態：已核准。** 2026-11-13 依工程師決策將 npm 統一版本由 `10.9.2` 更新為 `11.19.1`，同日工程師核准。

## 適用範圍

適用於在工程師本機開發 LINE 售服系統的 `apps/web` 與 `apps/server`。環境變數、`.env` 檔內容與 LINE 測試帳號設定見[環境設定]；正式環境部署見[部署規範]。

## 前置需求

| 工具 | 用途 | 必要 |
|---|---|---|
| Git | 取得原始碼 | 是 |
| Node.js 與 npm | 執行 Web 與 Server；版本見[環境設定][環境設定-runtime-與-port] | 是 |
| Docker Desktop | 啟動開發用 MySQL 與 Redis | 是 |
| HTTPS 通道工具（例如 ngrok 或 Cloudflare Tunnel） | 讓 LINE 連到本機 | 僅測試 LINE 功能時 |
| 測試用 LINE 官方帳號與憑證 | 完整 Development 環境的 LINE 必填設定 | 是 |

本機系統時區必須設為台北時間，原因見[環境設定][環境設定-時區]。

### Node.js／npm 與套件安裝基準

- Node.js 使用 `24.x`；根目錄 `.nvmrc` 提供版本管理工具參考，不會自動安裝或切換版本。
- npm 統一使用 `11.19.1`。先以 `node --version`、`npm --version` 確認版本；如需調整 npm，可執行 `npm install --global npm@11.19.1`。
- 根目錄 `package.json` 宣告版本限制與 package manager，`.npmrc` 的 `engine-strict=true` 讓不符合版本的安裝直接失敗。
- 所有 workspace 的依賴統一在 Repository 根目錄安裝，使用並提交根目錄 `package-lock.json`，不在各 App 建立獨立 lockfile。
- 首次取得專案、同步他人 lockfile 或重建依賴時，使用 `npm ci`。此指令會重建 `node_modules`，不更新 lockfile；manifest 與 lockfile 不一致時應先釐清原因。
- 新增或更新依賴時才使用 `npm install`，並一併提交 `package.json` 與 `package-lock.json` 的必要變更。例如新增 Web 依賴：`npm install <套件名稱> --workspace @replace-me-team-project/web`。
- 正常安裝保留套件 lifecycle scripts；Server 的 Prisma Client 產生仍受其環境設定影響，安裝成功不代表資料庫已準備完成。

## 首次啟動

以下指令在 Repository 根目錄以 PowerShell 執行，另有標示者除外。

本機 Development 的服務位址如下，完整環境約定見[環境設定][環境設定-runtime-與-port]。Redis／MySQL 使用映射到本機的連接埠，容器內服務埠維持 `6379`／`3306`；正式環境依[部署規範]。

| 服務 | Development 本機位址 |
| --- | --- |
| Web | `http://localhost:9994` |
| Server | `http://localhost:9995` |
| Redis | `127.0.0.1:9996` |
| MySQL | `127.0.0.1:9997` |

1. 取得原始碼並安裝套件：

   ```powershell
   git clone <repository-url>
   cd official-customer-service
   node --version
   npm --version
   npm ci
   ```

2. 先準備測試用 LINE 帳號、憑證與 LIFF 設定，建立環境檔並填入必填實際值；即使當次不測試 LINE 功能也須準備。各變數說明見[環境設定][環境設定-環境變數]：

   ```powershell
   Copy-Item -LiteralPath 'apps\web\.env.development.example' -Destination 'apps\web\.env.development'
   Copy-Item -LiteralPath 'apps\server\.env.development.example' -Destination 'apps\server\.env.development'
   ```

3. 啟動 MySQL 與 Redis：

   ```powershell
   docker compose -f docker-compose.dev.yml up -d
   ```

4. 在 `apps/server` 建立資料表並產生 Prisma Client：

   ```powershell
   cd apps\server
   npx prisma migrate dev
   npx prisma generate
   cd ..\..
   ```

5. 啟動 Web 與 Server：

   ```powershell
   npm run dev
   ```

6. 確認啟動成功：
   - 瀏覽器開啟 `http://localhost:9994` 可看到 Web 頁面。
   - 瀏覽器開啟 `http://localhost:9995/health` 回傳 `{"status":"ok"}`。

7. 需要測試 LINE 登入、LIFF、Webhook 或推播時，依[環境設定][環境設定-line-測試帳號與-https-通道]啟用 HTTPS 通道並設定回呼網址；測試帳號與憑證已於第 2 步準備。

## 日常開發

- 啟動：

  ```powershell
  docker compose -f docker-compose.dev.yml up -d
  npm run dev
  ```

- 停止：在執行 `npm run dev` 的視窗按 `Ctrl+C`，再執行 `docker compose -f docker-compose.dev.yml down`。資料保存在 Docker volume，停止後不會遺失。
- 取得他人變更後：
  - `package-lock.json` 有變更時，在 Repository 根目錄執行 `npm ci`。
  - `apps/server/prisma/migrations` 有變更時，在 `apps/server` 執行 `npx prisma migrate dev` 與 `npx prisma generate`。

## 常用指令

### 專案指令

在 Repository 根目錄執行。

| 指令 | 用途 |
|---|---|
| `npm run dev` | 同時啟動 Web 與 Server |
| `npm run dev:web` | 只啟動 Web |
| `npm run dev:server` | 只啟動 Server |
| `npm run typecheck` | 檢查所有 workspace 的 TypeScript 型別 |
| `npm run lint` | 檢查 Web 與 Server 的程式碼規則 |
| `npm run lint:fix` | 自動修正可修正的程式碼規則問題 |
| `npm run build` | 建置所有 workspace |

測試指令見[測試規範]。

### 資料庫指令

在 `apps/server` 執行。何時必須建立 Migration 及禁止事項以 [Migration 規範]為準。

| 指令 | 用途 |
|---|---|
| `npx prisma migrate dev --name <名稱>` | 會改變資料庫結構或約束時，修改 Prisma model（`prisma/models/**`，必要時含 `schema.prisma`）後建立 Migration，並套用至本機開發庫 |
| `npx prisma migrate dev` | 套用他人新增的 Migration |
| `npx prisma generate` | 依 Prisma schema（含 `models/**`）產生 Prisma Client |

## 開發流程

1. **確認需求**：對照[專案概覽]確認需求在專案範圍內。
2. **撰寫文件**：撰寫或更新模組文件（`docs/modules/`）；涉及 API 時，撰寫 API Contract（`docs/api-contracts/`）。
3. **核准文件**：由該模組的負責工程師核准。文件未核准前禁止實作。
4. **實作**：以 `角色：developer` 實作。完成後必須通過 `npm run typecheck`、`npm run lint` 與 `npm run build`。
5. **測試**：以 `角色：tester` 執行正式測試。
6. **檢查**：以 `角色：review` 檢查變更與文件是否一致。
7. **合併**：發 Pull Request 合併至 `dev`，方式見 [Git 分支與提交規則]。

實作中發現文件缺漏或與需求矛盾時，必須回到第 2 步更新文件並重新核准，不得以程式碼現況反推規格。

## Git 分支與提交規則

本專案依工程師於 2026-10-14 確認的採用決策，使用[團隊 Git 協作規範]與[團隊版本與發布規範]。採用範圍包含一般分支與緊急修補、Commit scope、PR 內容與合併條件，以及版本、重試、回滾與部署紀錄；通用條文由團隊文件維護，本文件不另複製。

這項專案採用決策不代表團隊草稿整份已核准。團隊文件後續修訂仍須確認對本專案的適用影響，不能僅因引用就推定已核准。專案測試通過條件依[測試規範]，部署步驟與 Web／Server 共同發布要求依[部署規範]。

## 目前限制

以下項目尚未實作，須由 `角色：developer` 調整；完成前「首次啟動」第 3、4 步無法執行：

- 開發用 Docker Compose 尚未建立；檔名與位置暫定為根目錄的 `docker-compose.dev.yml`。
- `apps/server/prisma/schema.prisma` 尚無內容，`prisma.config.ts` 尚未設定 Schema 路徑與資料庫連線，Prisma 指令也尚未讀取 `.env.development`。
- Workspace 套件名稱仍為範本預設的 `@replace-me-team-project/*`。
- Prettier 已安裝，但尚未提供格式化指令。

環境相關的限制見[環境設定][環境設定-目前限制]。

GitHub 尚未確認是否已對 `main` 與 `dev` 設定分支保護（禁止直接推送、限定合併方式）；須由 Repository 管理者在 GitHub 設定。

## 關聯文件

- [環境設定]
- [測試規範]
- [部署規範]
- [專案概覽]
- [Migration 規範]
- [資料庫規範]

[環境設定]: ./environments.md
[部署規範]: ./deployment.md
[環境設定-runtime-與-port]: ./environments.md#runtime-與-port
[環境設定-時區]: ./environments.md#時區
[環境設定-環境變數]: ./environments.md#環境變數
[環境設定-line-測試帳號與-https-通道]: ./environments.md#line-測試帳號與-https-通道
[測試規範]: ./testing.md
[Migration 規範]: ../../apps/server/docs/migrations.md
[專案概覽]: ./overview.md
[Git 分支與提交規則]: #git-分支與提交規則
[團隊 Git 協作規範]: ../standards/git-workflow.md
[團隊版本與發布規範]: ../standards/versioning.md
[環境設定-目前限制]: ./environments.md#目前限制
[資料庫規範]: ../../apps/server/docs/database.md
