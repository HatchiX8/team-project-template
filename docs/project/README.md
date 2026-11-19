# 專案文件導讀

**文件狀態：草稿。** 2026-11-19 依工程師要求重新整理，待核准；既有決策與未決事項維持原意。

供工程師定位共用範本的規範、設定與模組文件。根目錄 docs/ 的既有文件本次統一改為草稿；歷史決策仍保留，不代表各文件已重新核准。此狀態調整不涵蓋 apps/、openapi/ 或 project-agent/ 的文件。

## 文件分類與閱讀順序

| 分類 | 入口 | 適用方式 |
| --- | --- | --- |
| 跨專案共用規則 | [團隊工程規範]、[公版文件規範] | 團隊協作與文件呈現約定；規範與角色 Workflow 的同步限制仍依原文 |
| 範本技術設定與約定 | [系統架構]、[共用規範]、[環境設定]、[部署規範]、[開發指南]、[測試規範] | 依賴目前技術、埠號、時區與部署配置，新專案須核對 |
| 可續用的模組規格 | [模組入口]、[人員 API]、[Schema] | 授權與人員管理的既有設計，不是所有新專案都必須採用的通則 |
| 技術決策與清洗紀錄 | [架構決策]、[專案概覽] | Prisma／MySQL 選型及已確認清洗決策；歷史內容不轉成通用需求 |
| 操作手冊 | [本機開發]、[Migration 手冊]、[初始資料]、[Docker 手冊]、[疑難排解] | 配合新專案環境使用；疑難排解仍是待補內容 |

## 本次通用性核對

- 目前保留的模組為 access JWT 授權與通用人員管理；公司、LINE、報修等文字主要是已移除範圍、禁止輸入或歷史決策，不代表要恢復該功能。
- 技術版本、MySQL／Prisma 選型、admin／user、最後管理員保護、API 欄位、Log 保存天數、時區與部署埠號，屬範本設定或模組決策，不能視為不隨專案改變的通用原則。
- 清洗決策仍集中在 [專案概覽]，本入口不再維護跨目錄的逐檔核准清單，也不以過往核准紀錄覆蓋文件目前狀態。
- 未決的 Log 追蹤、日期 Adapter 驗證及尚未接入的正式測試等限制依各來源文件保留；本次不制定替代政策。

## 關聯文件

先讀 [專案概覽] 確認保留能力，再依工作內容選擇上表入口。

[團隊工程規範]: ../standards/README.md
[公版文件規範]: ../templates/documentation-standard.md
[系統架構]: ./architecture.md
[共用規範]: ./conventions.md
[環境設定]: ./environments.md
[部署規範]: ./deployment.md
[開發指南]: ./development.md
[測試規範]: ./testing.md
[模組入口]: ../modules/README.md
[人員 API]: ../api-contracts/orgMaintenance/README.md
[Schema]: ../schemas/README.md
[架構決策]: ../decisions/README.md
[專案概覽]: ./overview.md
[本機開發]: ../runbooks/local-development.md
[Migration 手冊]: ../runbooks/migration.md
[初始資料]: ../runbooks/initial-data.md
[Docker 手冊]: ../runbooks/production-docker.md
[疑難排解]: ../runbooks/troubleshooting.md
