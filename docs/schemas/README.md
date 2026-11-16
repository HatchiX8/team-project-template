# 資料表 Schema

> 提供資料表定義入口，以及初始 Migration 前的文件與模型核對方式。
>
> **文件狀態：已核准。**

人工維護並經工程師核准的資料表欄位定義放在：

```text
docs/schemas/<table>.md
```

- 一張資料表對應一支 Markdown；檔名使用 DB table 名（`snake_case`），例如 `users.md`。
- 本目錄是**個別資料表欄位定義的唯一維護來源**（DB／Prisma 名稱、型別、可空、預設、索引／唯一、FK、欄位語意）；只有個別文件明確標示已核准時，才可作為正式實作依據。草稿放在本目錄不代表已核准。
- 對應 Prisma 實作檔：`apps/server/prisma/models/<table>.prisma`（同樣一表一檔、同名）。
- 欄位型別、可空性、預設值或資料庫約束異動時，先改本目錄對應文件，再改 Prisma model，並依 [`apps/server/docs/migrations.md`](../../apps/server/docs/migrations.md) 建立 Migration。

## 每份表定義建議涵蓋

- 表用途與所屬模組
- 欄位表：DB 欄位名、Prisma 欄位名、型別、可空、預設、約束、語意
- 索引與唯一約束
- 關聯（FK／參照）
- 對應 Prisma 路徑：`apps/server/prisma/models/<table>.prisma`
- 關聯的模組 `data-rules.md`（業務規則；不在此重列）

基礎四欄（`create_id`、`create_time`、`update_id`、`update_time`）必須出現在每張表，完整共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)；各表文件不得另訂衝突規則。

## 不在本目錄範圍

- 不取代 [`apps/server/docs/database.md`](../../apps/server/docs/database.md) 的跨表共用規則（ORM、命名寫法 A、基礎四欄語意、Prisma 目錄約定）。
- 不取代模組 [`data-rules.md`](../modules/README.md)（驗證、狀態機、跨表一致性等業務規則）。
- 不取代模組流程（`flows.md`）或權限（`permissions.md`）文件。

## 初始 Migration 前的閱讀入口

先確認本次涉及的表文件已核准，再依 [資料庫規範] 核對 model，最後依 [Migration 規範] 與 [Migration 操作手冊] 準備連線與建立 SQL。`prisma validate` 通過只代表 schema 通過工具檢查，不代表文件與業務規則已核准。

2026-10-22 盤點時，12 份表文件的狀態如下；這是閱讀索引，後續狀態以各表文件開頭為準，不以本表代替核准：

| 當次狀態 | 文件 |
| --- | --- |
| 已核准 | [projects]、[project_members]、[refresh_tokens]、[login_records]、[api_request_records] |
| 草稿／待重新核准 | [companies]、[users]、[roles]、[project_equipments]、[project_reports]、[report_attachments]、[vendor_tickets] |

同次盤點另記錄下列當時差異與待辦；後續結果見下方「盤點後的更新」：

- 當時 [companies] 的草稿定義包含 `pending` 且建立時預設為 `pending`；當時 Company model 只有 `disabled`／`active`，預設 `active`。後續須先核准文件，再由 Developer 對齊，不反向用 model 覆寫文件。
- 內部公司已確認使用固定公司 UUID 辨識，由種子資料建立，不新增公司類型欄位；實際 UUID、設定位置與種子資料細節見 [companies 的內部公司辨識][companies-decisions]。
- [users]、[project_reports] 與 [vendor_tickets] 已修訂目前承接者、公司歸屬等語意，部分 model 註解仍沿用舊說明。註解落後不等於新增 DB 欄位，後續修正應區分說明與結構異動。
- 當時已核准的表亦參照草稿中的表，例如 `projects` 參照 `companies`／`users`；因此當時不能只憑部分表核准就一起遷移全部 12 表。

### 盤點後的更新

- 工程師已明確核准全部 12 份表文件：[companies]、[users]、[roles]、[projects]、[project_members]、[project_equipments]、[project_reports]、[report_attachments]、[vendor_tickets]、[refresh_tokens]、[login_records]、[api_request_records]。上方表格保留為歷史盤點，當前狀態仍以各文件開頭為準。
- Company model 的 `CompanyStatus` 已新增 `pending`，`status` 已改為 `@default(pending)`；原狀態與預設值差異已解除，詳細結果見 [companies]。
- 後續唯讀核對涵蓋 12 個 model、122 個欄位、12 個主鍵、11 個唯一約束、18 個一般索引與 15 個外鍵目標，未發現新的結構差異；這是靜態比對結果，不代表已產生、套用或驗證 Migration SQL。
- 2026-11-04：新增 [report_logs]（回報單操作紀錄）；[project_reports] 新增 `issue_reason`、`resolution_result` 欄位。兩份文件已由工程師核准，尚未對應 Prisma model 與 Migration。
- 內部公司 UUID、種子資料及模型註解等剩餘待辦仍依各自來源處理，不因表文件已核准就視為已實作或結案。各外鍵的刪除／更新行為須在後續 SQL 檢視時核對，不在本次文件同步中新增策略。

## 關聯文件

- [資料庫規範]：跨表約定、Prisma 設定與專用 shadow database 的連線及權限配置。
- [模組文件說明]：業務流程、權限與跨表規則。
- [Migration 規範]：何時建立 Migration、命名與提交要求。
- [Migration 操作手冊]：連線檢查、初始 Migration 準備與操作方式。

[資料庫規範]: ../../apps/server/docs/database.md
[模組文件說明]: ../modules/README.md
[Migration 規範]: ../../apps/server/docs/migrations.md
[Migration 操作手冊]: ../runbooks/migration.md
[projects]: ./projects.md
[project_members]: ./project_members.md
[refresh_tokens]: ./refresh_tokens.md
[login_records]: ./login_records.md
[api_request_records]: ./api_request_records.md
[companies]: ./companies.md
[users]: ./users.md
[roles]: ./roles.md
[project_equipments]: ./project_equipments.md
[project_reports]: ./project_reports.md
[report_attachments]: ./report_attachments.md
[vendor_tickets]: ./vendor_tickets.md
[report_logs]: ./report_logs.md
[companies-decisions]: ./companies.md#待確認事項
[companies-decisions]: ./companies.md#內部公司辨識
