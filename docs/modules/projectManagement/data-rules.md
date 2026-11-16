# projectManagement — 資料規則

> 專案管理模組的資料規則。個別表欄位見 schema，本檔不重列型別／可空／預設／DB 約束。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。前一版本：已核准。 2026-11-06 依最新版專案管理工作包修訂。

## 適用範圍

projectManagement 擁有的專案、設備與成員業務資料規則。

## 相關資料表

| 表 | Schema | 備註 |
| --- | --- | --- |
| `projects` | [`projects` schema][projects-schema] | 公司專案；`status` 為 `active`／`disabled` |
| `project_equipments` | [`project_equipments` schema][project_equipments-schema] | 專案設備；一列僅屬一專案 |
| `project_members` | [`project_members` schema][project_members-schema] | 接單／處理／備用人員；`(project_id, user_id)` UNIQUE |
| `companies`（參照） | [公司 schema][companies-schema] | 保存各公司發號進度 |
| `project_reports`（參照） | [`project_reports` schema][project_reports-schema] | 變更公司、刪除設備、解除成員前檢查 |

## 名詞

- **有效使用者**：`users.status = 'active'` 且 `company_id` 不是空的使用者；負責人與成員皆適用。
- **內部公司**、**未結回報單**：沿用 [orgMaintenance 資料規則][orgMaintenance-data-rules] 的定義。
- **未結回報單的目前承接者**：該專案回報單 `accepter_id` 對應的使用者，且該單為 `processing`，或 `completed` 且仍可駁回（`complete_time` 起 24 小時內且 `reject_quota > 0`）。

## 驗證

### 專案

- `projects.company_id` 表示專案所屬的客戶公司，Web 以此對應公司；不是使用者綁定公司的憑證。公司綁定憑證由其他欄位承載，其維護不屬本模組。
- 建立專案或啟用專案（`disabled`→`active`）時，所屬公司須為 `active`；`pending`／`disabled` 公司拒絕。
- 建立／更新專案時，`manager_user_id` 必須指向有效使用者，且 `role_id = 'manager'`（見 [`projects` schema][projects-schema]）。
- manager 建立專案時：`company_id` 只能指向客戶公司，不受建立者帳號所屬公司限制；`manager_user_id` 必須為建立者自己，建立完成後才可改派（見 [permissions.md]）。
- 專案只能屬於客戶公司；所有角色（含系統管理員）均不得把專案建在或實際改到內部公司，回 400／PROJECT_COMPANY_NOT_ELIGIBLE。
- 建立專案不接受 `status`，一律寫入 `active`。
- `name` 必填；不強制唯一。
- `start_date` 必填、`end_date` 可空；`end_date` 有值時不得早於 `start_date`。允許過去日期；`end_date` 不影響專案狀態。
- 編輯主檔只能改 `name`、`start_date`、`end_date`、`description`；專案或所屬公司在任何狀態都可以編輯。
- 專案負責人不可變更所負責專案的 `company_id`。
- `code` 必填且全系統唯一；產生格式為「公司代碼-流水號」；每公司從 001 遞增，至少三位、不足補零，超過 999 自然增位；不因日期或停用重置，成功使用的號碼不回收，並行發號不得重複。`code` 不能手動修改。
- 系統管理員變更 `company_id` 時：新公司須為 `active`；專案底下有任何回報單（不分狀態）即拒絕，因回報單透過專案歸屬公司，變更會讓舊回報單轉到新公司。通過後依新客戶公司的 `code` 重新執行流水號產生流程，同步更新專案 `code` 並維持全系統唯一；不保留原專案代碼。

### 專案發號

- 發號進度使用既有公司表欄位，不新增發號資料表；欄位、初始值、稽核與逐環境初始化要求見 [公司 schema][companies-schema]。
- 建立專案或實際變更公司時，由本模組 repository 在同一 DB 交易內檢查最新授權與業務限制、原子遞增目標公司進度、產生代碼並寫入專案，失敗全部回滾；並行不得重號。
- 移出公司的進度不減；同公司同值更新不取號、不更新資料或稽核。成功使用的號碼不回收。

### 輸入與更新

- 專案名稱、設備名稱及設備代碼先 trim，依 Unicode 碼點計數，上限依序為 100、100、50；必填內容不得為空。描述先 trim，空內容轉 null，UTF-8 上限 65,535 bytes。
- 日期為有效的 `YYYY-MM-DD`；`endDate` 僅可用 null 清空，不接受空字串。更新省略欄位保留原值。
- 主檔及設備部分更新至少提供一個允許欄位；空物件及未知欄位拒絕。正規化後同值成功且不更新資料或最後更新人／時間；僅實際變更才適用的限制不套用。
- 最後成功寫入為準，不增加版本參數；寫入時重新檢查最新授權、唯一性及引用限制。

### 設備

- 設備必須關聯有效 `project_id`。
- 新增或編輯設備時，設備代碼的半形英文轉大寫後儲存與判重，其他字元原樣比對，不直接依賴資料庫預設定序；同一專案內的設備 `code` 不可重複；編輯時須排除設備本身。不同專案可使用相同設備代碼。
- 已被任何回報單引用的設備不能刪除；未被引用者可硬刪，專案 `disabled` 時亦可。

### 成員

- 成員必須關聯有效 `project_id`。
- 成員須為有效使用者，且 `role_id` 只能是 `handler` 或 `admin`（依 [專案概覽][project-overview-roles]）。
- 負責人與成員不要求與專案所屬客戶公司一致。
- 成員仍是該專案未結回報單的目前承接者時，不能解除；可以切換類型。

## 唯一性語意

- `projects.code`：全系統唯一（見 schema UNIQUE）。
- `projects.name`：不強制唯一。
- `project_equipments.code`：同一 `project_id` 內不可重複，不同專案可重複；由應用層於新增與編輯時驗證。
- `project_members`：同一 `project_id`＋`user_id` 至多一列（見 schema UNIQUE）。
- 同一使用者在同一專案不可同時具備多個 `type`（因僅一列）；不新增複合 type，接單人不可兼任 handler 或 backup。
- `project_members.type`：`dispatcher`＝接單人、`handler`＝處理人員、`backup`＝備用人員；三種類型皆不設人數上限，可不指派。
- 成員 type 與回報單目前承接者分開：接單人接取回報後可自行處理，未派工時持續承接；派工只改變該單承接關係，不將接單人的成員 type 改為 handler。交接需求見 [flows.md]。
- 負責人（`manager_user_id`）不強制出現在 `project_members`；亦不因擔任負責人而自動成為 handler。

## 生命週期

- 專案：建立（一律 `status = 'active'`）→ 更新（含啟停、改派負責人）→ 不硬刪。
- 專案 `disabled`：禁止新建回報（見 [errorReports]）；禁止新增設備／成員；既有回報、設備、成員列保留；主檔與既有設備／成員列可維護。
- 設備：建立後固定歸屬原專案，只可維護設備本身資料或刪除（未被回報單引用時）；不可修改 `project_id`、移轉至其他專案或跨專案共用同一設備列。
- 成員：既有列可在 `dispatcher`／`handler`／`backup` 間切換單一類型或解除指派（移除成員列）；不可直接替換 `user_id` 換人。換人須先解除原指派，再新增另一人，並遵守新增的授權、角色、唯一性與專案狀態規則。
- 專案停用後，可切換既有成員類型或解除指派，但不能換入新人；解除後再次加入也屬新增。重新啟用不自動恢復已解除的指派。
- 所屬公司不是 `active` 時，仍可改派負責人、切換成員類型與解除成員。
- 改派負責人：第一版直接更新 `manager_user_id`；移交紀錄表見 [overview.md — 後續另案][overview-future]。

## 狀態機

- 專案：僅 `active`／`disabled`；允許轉換見 [flows.md]。
- 設備／成員：無獨立狀態機。

## 跨表一致性

- `projects.company_id`、`manager_user_id` 必須有效；負責人須符合角色條件。
- 設備與成員的 `project_id` 必須有效；成員須符合角色條件。
- 回報單引用專案／設備時的一致性見 [errorReports 資料規則][errorReports-data-rules]（含設備所屬專案須相符；專案須 `active` 才可新建回報）。
- 回報單沒有公司欄位，透過專案歸屬公司；因此有回報單的專案不能變更公司，被引用的設備不能刪除。

## 關聯文件

- [overview.md]：模組概覽。
- [overview.md — 後續另案][overview-future]：轉負責人移交表待辦。
- [flows.md]：流程與狀態轉換。
- [permissions.md]：權限。
- [公司 schema][companies-schema]：持久發號欄位及初始化要求。
- [`projects` schema][projects-schema]：專案資料表。
- [`project_equipments` schema][project_equipments-schema]：設備資料表。
- [`project_members` schema][project_members-schema]：成員資料表。
- [`project_reports` schema][project_reports-schema]：回報單資料表（前提檢查參照）。
- [專案概覽 — 專案身分][project-overview-roles]：成員可選角色。
- [errorReports]：回報單。
- [errorReports 資料規則][errorReports-data-rules]：回報資料規則。
- [orgMaintenance]：公司／人員。
- [orgMaintenance 資料規則][orgMaintenance-data-rules]：內部公司、未結回報單定義。

[overview.md]: ./overview.md
[overview-future]: ./overview.md#後續另案非第一版
[flows.md]: ./flows.md
[permissions.md]: ./permissions.md
[projects-schema]: ../../schemas/projects.md
[project_equipments-schema]: ../../schemas/project_equipments.md
[project_members-schema]: ../../schemas/project_members.md
[project_reports-schema]: ../../schemas/project_reports.md
[project-overview-roles]: ../../project/overview.md#專案身分
[errorReports]: ../errorReports/overview.md
[errorReports-data-rules]: ../errorReports/data-rules.md
[orgMaintenance]: ../orgMaintenance/overview.md
[orgMaintenance-data-rules]: ../orgMaintenance/data-rules.md

[companies-schema]: ../../schemas/companies.md
