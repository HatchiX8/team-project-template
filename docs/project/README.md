# LINE 售服系統專案文件

> LINE 售服系統的專案文件導覽，說明專案目標、架構、共用規範、環境、開發、測試與部署文件的位置及用途。
>
> **文件狀態：已核准。** 

## 適用範圍

適用於 LINE 售服系統的 `apps/web` 與 `apps/server`。各模組的流程、資料規則與權限由 [`docs/modules/`][docs/modules/] 定義；API 介面由 [`docs/api-contracts/`][docs/api-contracts/] 定義；本目錄不修改 monorepo 共用規範。

## 文件導覽

- 各文件是否可作為正式依據，以該文件自身的狀態及工程師明確核准的內容為準；本導覽的狀態不代表整個目錄均已核准。
- 草稿供討論與決策，不單獨作為實作依據。需要依賴草稿中的規則時，須先由工程師明確確認適用內容；模組文件與 API Contract 仍依開發流程核准後才實作。

| 文件 | 用途 |
|---|---|
| [專案概覽] | 專案目標、角色與權限、主要流程、案件狀態與專案範圍 |
| [系統架構] | 系統組成、請求路徑、身分驗證、LINE 整合、技術選用與部署架構 |
| [共用規範] | API 回應格式、HTTP 狀態碼、錯誤處理、日期時間、分頁、Log、前端儲存與回報單單號格式 |
| [環境設定] | 環境列表、環境變數、本機環境建立與 Secret 管理 |
| [開發指南] | 前置需求、首次啟動步驟、常用指令與開發流程 |
| [測試規範] | 測試層級、必須測試的項目、外部依賴處理與通過條件 |
| [部署規範] | 部署單位、首次上線準備、發布流程、版本規則與回滾 |

建議依上表順序閱讀；新成員建立本機環境時，可直接從[開發指南][開發指南-首次啟動]開始。

## 尚待實作項目

本次已確認的維護停機、相容性回滾、逾時通知與環境準備決策已整理進文件；本次未修改或驗證程式、部署設定及範圍外文件，不代表相關行為已實作或已同步。

各文件的「目前限制」列出文件已定義、但程式或設定尚未完成的項目，須由 `角色：developer` 處理：

- [系統架構：目前限制]
- [環境設定：目前限制]
- [開發指南：目前限制]
- [測試規範：目前限制]
- [部署規範：目前限制]

## 主要來源

- 《售服系統評估報告-v.1.2.pdf》（使用者提供；檔案尚未收錄於 repository）。
- 團隊討論結果：已直接整理進各文件。
- [ADR-0001：採用 Prisma 與 MySQL]
- [資料庫規範]
- [公版文件規範]：文件結構與待確認事項的撰寫依據。

背景參考：

- [Notion：團隊 agent workflow]
- [Notion：9/29 會議紀錄]
- [Notion：售服系統評估案]

[docs/modules/]: ../modules/README.md
[docs/api-contracts/]: ../api-contracts/README.md
[專案概覽]: ./overview.md
[系統架構]: ./architecture.md
[共用規範]: ./conventions.md
[環境設定]: ./environments.md
[開發指南]: ./development.md
[測試規範]: ./testing.md
[部署規範]: ./deployment.md
[開發指南-首次啟動]: ./development.md#首次啟動
[系統架構：目前限制]: ./architecture.md#目前限制
[環境設定：目前限制]: ./environments.md#目前限制
[開發指南：目前限制]: ./development.md#目前限制
[測試規範：目前限制]: ./testing.md#目前限制
[部署規範：目前限制]: ./deployment.md#目前限制
[ADR-0001：採用 Prisma 與 MySQL]: ../decisions/ADR-0001-prisma-mysql.md
[資料庫規範]: ../../apps/server/docs/database.md
[公版文件規範]: ../templates/documentation-standard.md
[Notion：團隊 agent workflow]: https://app.notion.com/p/3e2dc630e6b080408a51e861404939d2
[Notion：9/29 會議紀錄]: https://app.notion.com/p/3eadc630e6b080e3a0effc0dc7a884df
[Notion：售服系統評估案]: https://app.notion.com/p/ff4dc630e6b082a3954d018cbe020172
