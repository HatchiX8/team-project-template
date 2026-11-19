# 專案文件與核准紀錄

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

本文提供清洗目標的閱讀順序及逐檔核准清單，適用本聊天已確認的全部決策。工程師於 2026-11-19 確認修改建議後已執行清洗；保留精簡 Schema，移除舊 Migration／seed，未操作實際資料庫。

## 建議閱讀順序

1. [專案概覽]：全部選項及保留／移除邊界。
2. [授權規格]、[人員管理]、[人員 API]：通用授權與兩角色管理。
3. [Schema]、[資料庫規範]、[Migration 手冊]：精簡模型及新專案初始化邊界。
4. [環境設定]、[部署規範]、[開發指南]：Redis 選用與部署移除項目。
5. 下表其餘文件：各 App、共用能力、操作與描述的對齊。

## 已確認的本輪修訂文件

下表保留第一階段 54 份文件修訂索引，工程師已於本聊天確認修改建議並指示執行。原有未決事項仍未決，不代表允許執行資料庫命令；程式接線說明依實際結果同步。

| 文件 | 核對重點 |
| --- | --- |
| [README.md][核准文件-1] | 清洗範圍、通用規範或引用同步 |
| [apps/server/docs/README.md][核准文件-2] | 清洗範圍、通用規範或引用同步 |
| [apps/server/docs/architecture.md][核准文件-3] | 清洗範圍、通用規範或引用同步 |
| [apps/server/docs/background-jobs.md][核准文件-4] | 清洗範圍、通用規範或引用同步 |
| [apps/server/docs/database.md][核准文件-5] | 清洗範圍、通用規範或引用同步 |
| [apps/server/docs/logging.md][核准文件-6] | 清洗範圍、通用規範或引用同步 |
| [apps/server/docs/migrations.md][核准文件-7] | 清洗範圍、通用規範或引用同步 |
| [apps/server/docs/redis.md][核准文件-8] | 環境、選用服務或操作邊界 |
| [apps/server/docs/transactions.md][核准文件-9] | 清洗範圍、通用規範或引用同步 |
| [apps/server/src/infrastructure/database/README.md][核准文件-10] | 清洗範圍、通用規範或引用同步 |
| [apps/server/src/infrastructure/redis/README.md][核准文件-11] | 環境、選用服務或操作邊界 |
| [apps/server/src/modules/README.md][核准文件-12] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/README.md][核准文件-13] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/localization.md][核准文件-14] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/responsive-design.md][核准文件-15] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/routing.md][核准文件-16] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/setup/date-time.md][核准文件-17] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/setup/environment.md][核准文件-18] | 環境、選用服務或操作邊界 |
| [apps/web/docs/setup/http-client.md][核准文件-19] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/setup/intl-setup.md][核准文件-20] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/setup/redux-store.md][核准文件-21] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/state-management.md][核准文件-22] | 清洗範圍、通用規範或引用同步 |
| [apps/web/docs/testing.md][核准文件-23] | 清洗範圍、通用規範或引用同步 |
| [apps/web/src/components/common/table/README.md][核准文件-24] | 清洗範圍、通用規範或引用同步 |
| [apps/web/src/store/README.md][核准文件-25] | 清洗範圍、通用規範或引用同步 |
| [docs/api-contracts/README.md][核准文件-26] | 清洗範圍、通用規範或引用同步 |
| [docs/api-contracts/orgMaintenance/README.md][核准文件-27] | 通用人員管理與契約 |
| [docs/api-contracts/orgMaintenance/common.md][核准文件-28] | 通用人員管理與契約 |
| [docs/api-contracts/orgMaintenance/list-users.md][核准文件-29] | 通用人員管理與契約 |
| [docs/api-contracts/orgMaintenance/update-user.md][核准文件-30] | 通用人員管理與契約 |
| [docs/decisions/ADR-0001-prisma-mysql.md][核准文件-31] | 清洗範圍、通用規範或引用同步 |
| [docs/decisions/README.md][核准文件-32] | 清洗範圍、通用規範或引用同步 |
| [docs/modules/README.md][核准文件-33] | 清洗範圍、通用規範或引用同步 |
| [docs/modules/access-auth/overview.md][核准文件-34] | 通用 JWT 授權 |
| [docs/modules/orgMaintenance/data-rules.md][核准文件-35] | 通用人員管理與契約 |
| [docs/modules/orgMaintenance/flows.md][核准文件-36] | 通用人員管理與契約 |
| [docs/modules/orgMaintenance/overview.md][核准文件-37] | 通用人員管理與契約 |
| [docs/modules/orgMaintenance/permissions.md][核准文件-38] | 通用人員管理與契約 |
| [docs/project/README.md][核准文件-39] | 清洗範圍、通用規範或引用同步 |
| [docs/project/architecture.md][核准文件-40] | 清洗範圍、通用規範或引用同步 |
| [docs/project/conventions.md][核准文件-41] | 清洗範圍、通用規範或引用同步 |
| [docs/project/deployment.md][核准文件-42] | 環境、選用服務或操作邊界 |
| [docs/project/development.md][核准文件-43] | 環境、選用服務或操作邊界 |
| [docs/project/environments.md][核准文件-44] | 環境、選用服務或操作邊界 |
| [docs/project/overview.md][核准文件-45] | 清洗範圍、通用規範或引用同步 |
| [docs/project/testing.md][核准文件-46] | 清洗範圍、通用規範或引用同步 |
| [docs/runbooks/initial-data.md][核准文件-47] | 環境、選用服務或操作邊界 |
| [docs/runbooks/local-development.md][核准文件-48] | 環境、選用服務或操作邊界 |
| [docs/runbooks/migration.md][核准文件-49] | 環境、選用服務或操作邊界 |
| [docs/runbooks/production-docker.md][核准文件-50] | 環境、選用服務或操作邊界 |
| [docs/schemas/README.md][核准文件-51] | 精簡 User／Role 模型 |
| [docs/schemas/roles.md][核准文件-52] | 精簡 User／Role 模型 |
| [docs/schemas/users.md][核准文件-53] | 精簡 User／Role 模型 |
| [openapi/README.md][核准文件-54] | 清洗範圍、通用規範或引用同步 |

## 已移除文件

共移除 99 份舊業務 Markdown：售服模組與第二階段計畫、公司／專案／報修／統計／稽核／登入綁定契約、11 份專屬 Schema、LINE 設定手冊及兩份業務 ADR。保留本輪精簡後的 orgMaintenance 文件及 Prisma／MySQL ADR；原文可由 Git 歷史追溯，不新增封存副本。刪除清單以本輪 git diff 的 D 項為準，核准時一併檢視。

## 尚未執行與保留限制

- 程式與設定已清洗，OpenAPI 已重新產生。Prisma format／validate／generate、前後端 typecheck／build、lint、Compose 靜態解析及替代 Repository 的 API 檢查已完成；lint 無錯誤，Header 保留既有原生 img 效能提醒。
- 沒有預設登入、換票、帳號建立或首位管理員流程；新專案自行設計。兩角色仍須初始化相應 Role 列，Schema 本身不建立資料。
- 原有日期 Adapter 完整驗證、無 HTTP 請求時的 Log 追蹤等未決內容仍維持未決，不因本文整理變成需求已定案。
- 正式 HTTP 映射沿用現有 8880:80；舊文字與設定差異已在部署規範註明，憑證驗證前需由新專案確認外部 80 可達。
- 未執行真實資料庫、Docker 映像建置或部署及 Tester 正式測試；替代 Repository 檢查不能證明 MySQL 並行鎖定已實際驗證。

[專案概覽]: ./overview.md
[授權規格]: ../modules/access-auth/overview.md
[人員管理]: ../modules/orgMaintenance/overview.md
[人員 API]: ../api-contracts/orgMaintenance/README.md
[Schema]: ../schemas/README.md
[資料庫規範]: ../../apps/server/docs/database.md
[Migration 手冊]: ../runbooks/migration.md
[環境設定]: ./environments.md
[部署規範]: ./deployment.md
[開發指南]: ./development.md

[核准文件-1]: ../../README.md
[核准文件-2]: ../../apps/server/docs/README.md
[核准文件-3]: ../../apps/server/docs/architecture.md
[核准文件-4]: ../../apps/server/docs/background-jobs.md
[核准文件-5]: ../../apps/server/docs/database.md
[核准文件-6]: ../../apps/server/docs/logging.md
[核准文件-7]: ../../apps/server/docs/migrations.md
[核准文件-8]: ../../apps/server/docs/redis.md
[核准文件-9]: ../../apps/server/docs/transactions.md
[核准文件-10]: ../../apps/server/src/infrastructure/database/README.md
[核准文件-11]: ../../apps/server/src/infrastructure/redis/README.md
[核准文件-12]: ../../apps/server/src/modules/README.md
[核准文件-13]: ../../apps/web/docs/README.md
[核准文件-14]: ../../apps/web/docs/localization.md
[核准文件-15]: ../../apps/web/docs/responsive-design.md
[核准文件-16]: ../../apps/web/docs/routing.md
[核准文件-17]: ../../apps/web/docs/setup/date-time.md
[核准文件-18]: ../../apps/web/docs/setup/environment.md
[核准文件-19]: ../../apps/web/docs/setup/http-client.md
[核准文件-20]: ../../apps/web/docs/setup/intl-setup.md
[核准文件-21]: ../../apps/web/docs/setup/redux-store.md
[核准文件-22]: ../../apps/web/docs/state-management.md
[核准文件-23]: ../../apps/web/docs/testing.md
[核准文件-24]: ../../apps/web/src/components/common/table/README.md
[核准文件-25]: ../../apps/web/src/store/README.md
[核准文件-26]: ../api-contracts/README.md
[核准文件-27]: ../api-contracts/orgMaintenance/README.md
[核准文件-28]: ../api-contracts/orgMaintenance/common.md
[核准文件-29]: ../api-contracts/orgMaintenance/list-users.md
[核准文件-30]: ../api-contracts/orgMaintenance/update-user.md
[核准文件-31]: ../decisions/ADR-0001-prisma-mysql.md
[核准文件-32]: ../decisions/README.md
[核准文件-33]: ../modules/README.md
[核准文件-34]: ../modules/access-auth/overview.md
[核准文件-35]: ../modules/orgMaintenance/data-rules.md
[核准文件-36]: ../modules/orgMaintenance/flows.md
[核准文件-37]: ../modules/orgMaintenance/overview.md
[核准文件-38]: ../modules/orgMaintenance/permissions.md
[核准文件-39]: README.md
[核准文件-40]: architecture.md
[核准文件-41]: conventions.md
[核准文件-42]: deployment.md
[核准文件-43]: development.md
[核准文件-44]: environments.md
[核准文件-45]: overview.md
[核准文件-46]: testing.md
[核准文件-47]: ../runbooks/initial-data.md
[核准文件-48]: ../runbooks/local-development.md
[核准文件-49]: ../runbooks/migration.md
[核准文件-50]: ../runbooks/production-docker.md
[核准文件-51]: ../schemas/README.md
[核准文件-52]: ../schemas/roles.md
[核准文件-53]: ../schemas/users.md
[核准文件-54]: ../../openapi/README.md
