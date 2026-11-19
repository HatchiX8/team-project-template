# 團隊命名規範

**文件狀態：草稿。** 2026-11-19 依工程師要求重新整理，待核准；既有決策與未決事項維持原意。

> 整理團隊共用的命名約定，讓工程師與 Agent 使用一致的名稱格式。

## 適用範圍

團隊專案中的資料夾、檔案、Type、Schema，以及程式碼中的變數與函式。

## 命名規則

### 資料夾

- 資料夾名稱使用小駝峰（camelCase）。
- 資料夾名稱至少由兩個單字組成，例如 `caseManagement`。

### 檔案

- 自訂程式檔案主名稱使用大駝峰（PascalCase）；副檔名不納入駝峰命名。
- 自訂 Markdown 文件主名稱使用 `kebab-case`，例如 `git-workflow.md`。
- 自訂檔案主名稱至少由兩個單字組成，例如 `CaseService.ts`；固定用途名稱與工具產生檔案依下方豁免處理。

### Type

- Type 名稱使用大駝峰（PascalCase）。
- Type 名稱至少由兩個單字組成，例如 `CaseStatus`。

### 資料庫結構與 ORM

本節的 Schema 指資料庫結構，不指程式中的資料驗證 Schema 物件；後者依變數、函式或 Type 的對應規則命名。

- 資料庫 Schema、實體資料表及實體欄位名稱使用底線分隔（snake_case），例如 `customer_service`、`service_cases`、`user_id`。
- ORM Model 名稱使用大駝峰（PascalCase），例如 `ServiceCase`；程式端欄位使用小駝峰（camelCase），例如 `userId`。
- 透過 ORM 的映射設定對應資料庫實體名稱，不將程式端命名直接套用到資料庫名稱。

### 變數與函式

- 變數名稱使用小駝峰（camelCase），例如 `caseCount`。
- 函式名稱使用小駝峰（camelCase），例如 `getCaseList`。

## 固定用途名稱豁免

- 工具、框架或專案結構的固定用途名稱，可以豁免上述格式與至少兩個單字的要求。
- 固定用途名稱例如 `web`、`server`、`src`、`index.ts`、`package.json`、`tsconfig.json`、`README.md` 與 `AGENTS.md`。
- 框架要求的檔名依框架約定保留，例如 Next.js 的 `page.tsx`、`layout.tsx` 與 `route.ts`。
- 工具產生的檔案依工具命名，不為符合自訂檔案規範而手動改名。
- 自訂名稱不得僅因目前已存在，就推定為固定用途名稱。

## 既有名稱的適用方式

- 既有名稱不要求全面改名；單純修改內容時，不必順便重新命名。
- 新增或主動重新命名時，遵循本規範及已核准的專案例外。
- 保留既有名稱是逐步適用的安排，不代表該名稱取得固定用途豁免。

## 關聯文件

- [團隊工程規範]：規範索引與導讀順序。
- [Agent 操作範圍]：Agent 修改邊界。

[團隊工程規範]: README.md
[Agent 操作範圍]: agent-operations.md
