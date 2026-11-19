# 後端架構

> 說明後端目錄與模組分工，幫助判斷程式應放在哪裡。
>
**文件狀態：草稿。** 依本輪已確認的後端清洗決策更新，待核准；既有未決事項維持未決。

## 用途與常用做法

新增模組時可從 `module-template` 開始；詳細實作與檢查清單見 [模組開發規範][modules-readme]。資料庫連線、Prisma schema 與 Migration 的路徑見 [資料庫規範][database-docs]，本文件不重列。背景工作的觸發、重試與失敗處理見 [背景工作規範][background-jobs-docs]；程式落點見下方 `jobs/`。

## 長期原則

- 每個功能的程式應有清楚的責任，讓讀者能找到請求處理、業務邏輯與資料存取的位置。
- 跨模組共用的能力與單一模組的業務邏輯分開放置。
- `module-template` 僅作範本；正式功能應新建資料夾，勿在範本上累積業務邏輯。
- `docs/modules` 的上下游描述業務與資料關係，不要求也不允許以模組目錄互相 import 來實作。

## 專案設定與約定

### 後端目錄

以下路徑以 `apps/server/src` 為起點。

```text
src/
├─ app.ts            # 建立 Express App，掛載共用 Middleware 與 API 路徑
├─ index.ts          # Process 啟動入口
├─ config/           # 環境變數與應用設定
├─ middlewares/      # 可共用的 Express Middleware（例如授權與錯誤處理）
├─ modules/          # 依商業功能組織的後端模組
├─ jobs/             # 背景工作：未來背景工作落點；本輪不保留預設排程
├─ infrastructure/   # Database、Cache、Storage 與外部服務實作
├─ scripts/          # 手動工具（例如 OpenAPI 產生器）；移除業務 seed
├─ shared/           # 確實跨模組共用的基礎能力
└─ types/            # 跨模組或全域 TypeScript 型別（若適用）
```

Prisma Client 與資料庫連線放在 `infrastructure/database`；Prisma schema 與 Migration 放在 `apps/server/prisma`（細節見 [資料庫規範][database-docs]）。`jobs/` 目錄用途見 [jobs README][jobs-readme]。

### 跨資料夾依賴方向

允許的依賴：

- `modules` → `infrastructure`、`shared`、`config`、`middlewares`、`types`
- `infrastructure` → `shared`、`config`
- `middlewares` → `shared`、`types`
- `jobs` → `modules`、`infrastructure`、`shared`、`config`、`types`（作為背景工作的組合／觸發入口）
- `scripts` → `infrastructure`、`shared`、`config`（作為手動執行的維運腳本入口）
- OpenAPI 產生器可引用各模組的純描述檔（*.openapi.ts）進行彙整；這是本次指定模組化配置的工具組合例外，不得由此匯入 route、controller、service、repository 或啟動資料庫／外部服務。
- `app.ts`、`index.ts` → 各資料夾（作為 HTTP 與程序啟動的組合入口）

禁止的依賴：

- `infrastructure`、`shared`、`config`、`middlewares`、`types` → `modules`
- `modules` 之間互相 import（包含對方的 `repository`、`service`、`controller`、`route`）
- `modules` → `jobs`（背景觸發由 `jobs/` 或啟動入口組裝，不由業務模組反向依賴）

未列在上方「允許的依賴」中的跨資料夾依賴一律禁止。若需新增允許的依賴，必須先更新本文件。

跨表查詢：需要讀寫他模組所維運的資料表時，在**本模組**的 `*.repository.ts` 撰寫所需查詢；不透過 import 他模組的 repository。不要求因此把查詢抽到 `shared/`。

### 背景工作程式放置

本範本移除報修排程及啟停接線，不要求保留無使用端的 node-cron／p-queue 依賴。日後新專案如需排程／佇列，另行核准選型與工作規則；通用設計參考 [背景工作規範][background-jobs-docs]，不在本輪新增示範。

### 模組命名與分工

一個商業功能對應一個資料夾（例如 `users/`、`orders/`）。檔名採「模組名 + 層級」，例如 `users.route.ts`、`users.service.ts`。

請求處理順序：`route → controller → service → repository`；模組型別集中於 `*.types.ts`。以下為導讀摘要；詳細實作約定只在 [模組開發規範][modules-readme] 維護。

| 檔案 | 負責什麼 | 邊界 |
| --- | --- | --- |
| `*.route.ts` | URL、HTTP method，對應 controller | 不做參數檢查、商業邏輯、資料存取 |
| `*.controller.ts` | 參數／型別檢查，呼叫 service，回傳 HTTP | 不實作商業規則，不直接呼叫 repository |
| `*.service.ts` | 商業邏輯；經 repository 存取資料 | 不使用 Express `req`／`res` |
| `*.repository.ts` | 資料存取 | 不做商業判斷，不處理 HTTP |
| `*.types.ts` | 模組內共用型別 | 型別不散落其他檔案 |

```text
modules/
├─ index.ts                 # 轉 export 各模組 route，供 app.ts 引用
├─ README.md                # 模組開發完整規範
└─ module-template/         # 範例模組（可複製後改名）
   ├─ template.route.ts
   ├─ template.controller.ts
   ├─ template.service.ts
   ├─ template.repository.ts
   └─ template.types.ts
```

### 新增模組與掛載路由

1. 複製 `module-template`，調整資料夾與檔名。
2. 實作 route／controller／service／repository／types。
3. 模組 `*.route.ts` 結尾須 `export default routes`。
4. 於 `modules/index.ts` 增加轉 export；此檔只轉 export，不使用 `app.use`。
5. 於 `app.ts` 引入 route，掛載實際 API 路徑。module-template 只供複製，預設不轉 export 或掛載；純 OpenAPI 描述也不會自動掛載 HTTP 路由。

## 關聯文件

- [模組開發規範][modules-readme]：模組分層實作、命名與掛載步驟。
- [資料庫規範][database-docs]：Prisma 連線、schema 與 Migration 路徑。
- [背景工作規範][background-jobs-docs]：排程、佇列、重試與失敗處理。
- [jobs README][jobs-readme]：`src/jobs/` 目錄用途。

[modules-readme]: ../src/modules/README.md
[database-docs]: ./database.md
[background-jobs-docs]: ./background-jobs.md
[jobs-readme]: ../src/jobs/README.md

## 本範本的 HTTP 與選用能力

目前掛載 /health 與受授權保護的 /api/users；/api/templates 未掛載。Web 使用同源 /api，由開發 Next.js 或正式 Nginx 代理；Server 不預設啟用 CORS，無跨來源白名單或相關環境設定。

Redis 與檔案 Log 保留為選用能力。Redis Client 由新專案明確接入生命週期；winston、winston-daily-rotate-file、LOG_DIR／LOG_LEVEL 尚未接入檔案輸出，不表示已有 Logger。
