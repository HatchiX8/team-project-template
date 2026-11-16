# 後端上手與文件導讀

> 協助工程師與新進人員了解後端架構、安排閱讀順序，並依實作情境找到需要的文件。
>
> **文件狀態：已核准。** 本文件是閱讀入口，詳細約定與核准狀態以各來源文件為準。

## 適用範圍

適用於接手或開發 `apps/server` 的工程師，包括新增 API、調整資料表、實作背景工作與追查問題。第一次接觸專案可依下方順序閱讀；已有明確任務時，可直接查「依實作情境找文件」。

## 建議閱讀順序

1. **了解系統用途**：從 [專案文件入口](../../../docs/project/README.md)認識專案目標、主要角色與系統組成。
2. **準備本機環境**：閱讀 [開發指南](../../../docs/project/development.md#首次啟動)與 [環境設定](../../../docs/project/environments.md)。也要閱讀其中的「目前限制」，確認哪些步驟尚有未完成的實作；這份 README 不另維護安裝與啟動指令。
3. **了解後端程式怎麼分工**：先讀 [後端架構](./architecture.md)，再讀 [模組開發規範](../src/modules/README.md)，了解目錄、分層、範本與路由掛載方式。
4. **了解手上的業務功能**：從 [模組文件入口](../../../docs/modules/README.md)找到對應模組，閱讀目的、流程、資料規則與權限。涉及 API 時，再確認 [API 契約](../../../docs/api-contracts/README.md)的請求、回應與錯誤描述。
5. **依任務補讀技術文件**：需要存取資料、使用 Redis、修改結構、處理交易或背景工作時，參考下方情境與文件導覽，不必一次讀完所有規範。

## 後端架構概覽

以下是 [後端架構](./architecture.md)的導讀摘要，詳細目錄與分層約定由來源文件維護。

```text
apps/server/
├─ src/
│  ├─ index.ts          # 程式啟動入口
│  ├─ app.ts            # 建立 Express App，掛載 Middleware 與 API 路徑
│  ├─ config/           # 環境變數與應用設定
│  ├─ middlewares/      # 共用請求處理，例如檔案上傳
│  ├─ modules/          # 依業務功能分類的模組
│  ├─ jobs/             # 背景工作：node-cron／p-queue 註冊與觸發入口
│  ├─ infrastructure/   # 資料庫、快取、儲存與外部服務實作
│  ├─ shared/           # 跨模組共用能力
│  └─ types/            # 跨模組或全域型別（若適用）
└─ prisma/             # 資料模型與 Migration
```

一般 API 的模組處理順序為：

```text
route → controller → service → repository
```

`route` 對應 URL 與 HTTP method；`controller` 檢查參數並處理 HTTP 回應；`service` 處理業務邏輯；`repository` 負責資料存取。模組內共用型別集中在 `*.types.ts`。

新增模組可從 `src/modules/module-template` 開始；各層實作、命名、export 與 API 路徑掛載步驟見 [模組開發規範](../src/modules/README.md)。Prisma 設定檔、連線與 model 的位置見 [資料庫規範](./database.md)。

## 依實作情境找文件

以下是建議閱讀路徑，具體要求與操作仍依來源文件及其核准狀態確認。

| 實作情境 | 先了解什麼 | 接著參考什麼 |
| --- | --- | --- |
| 新增或修改 API | 對應 [模組流程與權限](../../../docs/modules/README.md)、[API 契約](../../../docs/api-contracts/README.md) | [模組開發規範](../src/modules/README.md)、[專案共用規範](../../../docs/project/conventions.md)的回應與錯誤處理約定 |
| 新增資料表或修改欄位 | 對應 [資料表定義](../../../docs/schemas/README.md)、模組資料規則 | [資料庫規範](./database.md)、[Migration 規範](./migrations.md)；套用與回退再讀 [Migration 操作手冊](../../../docs/runbooks/migration.md) |
| 一次操作有多個資料庫寫入步驟 | 模組流程與資料規則，確認哪些步驟必須一起成功 | [交易規範](./transactions.md)的交易範圍、失敗與重試限制 |
| 使用 Redis 共用連線、快取或限流 | 模組用途、資料可見範圍與失敗時的處理要求 | [Redis 共用 Client 規範][redis-docs]；模組快取期限與限流實作細節仍須確認，文件不代表 Client 已完成接線 |
| 實作排程、通知或其他背景工作 | 模組的觸發條件、處理資料與業務流程 | [背景工作規範](./background-jobs.md)；涉及資料庫寫入或失敗紀錄時，再讀 [交易規範](./transactions.md)與 [Log 規範](./logging.md) |
| 記錄錯誤或追查請求 | 區分程式 Log 與資料庫稽核紀錄 | [Log 規範](./logging.md)；登入或 API 稽核需求見 [accessRecords 模組](../../../docs/modules/accessRecords/overview.md) |
| 規劃功能驗證 | 對應模組的預期行為與 API 契約 | [專案測試規範](../../../docs/project/testing.md)、[後端測試文件](./testing.md)；適用範圍與核准狀態依各文件確認 |

## 本目錄文件用途

| 文件 | 解決什麼問題 |
| --- | --- |
| [architecture.md](./architecture.md) | 程式放在哪裡、模組各層如何分工 |
| [database.md](./database.md) | 資料庫連線、Prisma 目錄、命名與共用欄位 |
| [redis.md][redis-docs] | 共用 Client、啟動驗證、逾時與重連、失敗與關閉處理，以及 Key／TTL 原則 |
| [migrations.md](./migrations.md) | 哪些結構變更需要 Migration，如何建立、命名與提交 |
| [transactions.md](./transactions.md) | 哪些寫入需要一起提交或回滾，以及交易與重試限制 |
| [logging.md](./logging.md) | Log 等級、欄位、敏感內容與稽核紀錄的分工 |
| [background-jobs.md](./background-jobs.md) | 排程、佇列、重複執行、工作重試與失敗處理 |
| [testing.md](./testing.md) | 後端測試範圍與標準的待定義項目，目前尚未形成可直接採用的測試指引 |

## 文件怎麼讀

- **用途與常用做法**：先了解文件解決的問題與工作起點。
- **長期原則**：閱讀基本要求與責任邊界。
- **專案設定與約定**：確認專案採用的工具、路徑、命名與實作方式。
- **待確認事項**：辨識尚未決定的內容；候選方案與示意範例不能當作已定標準。

實作前確認來源文件的核准狀態；詳細開發與文件核准流程見 [開發指南](../../../docs/project/development.md#開發流程)。這份導讀不代表來源文件已核准，也不代表文件描述的環境或功能均已實作完成。

## 業務、介面與資料文件的位置

- [模組文件](../../../docs/modules/README.md)：`overview.md` 說明目的與邊界，`flows.md` 說明流程，`data-rules.md` 說明業務資料規則，`permissions.md` 說明權限與可見範圍。
- [API 契約](../../../docs/api-contracts/README.md)：定義 Endpoint、Request、Response、驗證、錯誤與行為約定。
- [資料表文件](../../../docs/schemas/README.md)：定義個別資料表的欄位、型別、約束與關聯；與模組業務規則分開維護。

找不到適用規則，或來源文件互相矛盾時，先向負責工程師確認，不用 README 的摘要自行補成設計決策。

[redis-docs]: ./redis.md
