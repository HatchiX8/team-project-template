# 團隊共用專案範本

> **文件狀態：待核准。**

提供團隊建立 Web 專案的 monorepo 基礎，整合前後端、共用元件、開發指令及 Agent 工作流程。適用新專案負責人與開發人員。

## 目前狀態

本範本提供前後端、精簡 Schema、OpenAPI 與 Compose 基線。前後端型別／建置、lint、Prisma 靜態檢查及 Compose 解析已執行；未操作實際資料庫，正式測試與真實資料庫驗證另行安排。

提供通用授權、人員管理、共用元件與模組範例，Redis 為選用能力。新專案範圍填寫於 [專案概覽]，文件入口見 [文件導讀]。

## 開案準備

先依[新專案文件建置指南]填寫專案概覽並確認採用範圍，再逐模組建立需求。

1. 使用範本建立新 repository，替換 replace-me-team-project 套件名稱、workspace 指令、畫面及 API 標題，同步 lockfile。
2. 依新專案設定資料庫、帳號、連接埠、網域及 Log 路徑；範例不放入真實憑證。
3. 清洗後只保留精簡 Schema，沒有初始 Migration／seed；新專案先確認模型，再建立自己的遷移與初始資料。
4. 新專案自行接入登入、換票與首位管理員建立方式；人員 API 仍須有效 access JWT 與 admin，不提供預設 token。
5. 依 [Agent 入口設定] 設定團隊 Agent 及選用的個人入口，分流規則見 [Agent 入口]。

## 專案結構

| 位置 | 用途 |
| --- | --- |
| apps/web | Next.js／React／Tailwind 前端 |
| apps/server | Express／Prisma 後端 |
| packages | 共用套件位置 |
| docs | 規範、Schema、模組及 API 文件 |
| openapi | API 描述與產物 |
| agent-entry | 團隊與個人 Agent 入口設定範例 |
| project-agent | 原有團隊角色與工作流程文件 |
| scripts | 根目錄工具 |
| nginx | 部署代理 |

## 安裝、啟動與指令

環境為 Git、Node.js 24.22.3、npm 11.19.1、Docker Desktop／Compose，版本以 package.json／.nvmrc 為準。依 [開發指南] 安裝及啟動；環境檔依 [環境設定]，資料庫依 [Migration 規範]。本輪不執行資料庫操作。

| 指令 | 用途 |
| --- | --- |
| npm ci | 統一安裝 workspaces |
| npm run dev | 同時啟動 Web／Server |
| npm run dev:web | Web，本機 9994 |
| npm run dev:server | Server，本機 9995，健康檢查 /health |
| npm run lint | 程式規則 |
| npm run typecheck | 型別檢查 |
| npm run build | 建置 |
| npm run openapi:generate | 產生已登錄 API 描述 |

目前沒有登入／換票 API 與 test 指令；不將未執行檢查視為通過。正式部署依 [部署規範]，不能直接對既有售服庫使用精簡 Schema 或刪除資料 volume。

[專案概覽]: docs/project/overview.md
[文件導讀]: docs/project/README.md
[Agent 入口]: AGENTS.md
[Agent 入口設定]: agent-entry/README.md
[開發指南]: docs/project/development.md
[環境設定]: docs/project/environments.md
[Migration 規範]: apps/server/docs/migrations.md
[部署規範]: docs/project/deployment.md

[新專案文件建置指南]: docs/project/project-start.md
