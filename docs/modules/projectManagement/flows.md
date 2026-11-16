# projectManagement — 流程

> 專案、設備與成員指派的流程與專案啟停。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。前一版本：已核准。 2026-11-06 依最新版專案管理工作包修訂。

## 適用範圍

projectManagement 模組內專案／設備／成員維護；不含回報單處理（見 [errorReports]）。  
操作授權見 [permissions.md]；資料規則與「有效使用者」定義見 [data-rules.md]。

## 正常流程

1. 客戶驗收後，由具備權限者建立專案：指定客戶公司、負責人、名稱、時程（`start_date` 必填、`end_date` 可空）與描述。
   - 所屬公司須為 `active`；`pending`／`disabled` 公司拒絕。所有角色（含系統管理員）只能選客戶公司，內部公司回 400／PROJECT_COMPANY_NOT_ELIGIBLE。
   - 所有 manager 均可建案，不受帳號所屬公司限制；manager 建立時負責人必須為自己。系統管理員可指定任何符合資格的 manager 為負責人。
   - 不接受 `status`，一律建立為 `active`；`code` 依客戶公司 `code`＋流水號產生（見 [data-rules.md]）。
2. 新增專案設備（可選）。
3. 專案負責人依成員維護權限指派接單／處理／備用人員（`dispatcher`／`handler`／`backup`；系統管理員維護權沿用 [permissions.md]）；成員只能是 `handler` 或 `admin` 角色的有效使用者。三種類型皆不設人數上限，可不指派，同一人不可兼任。類型規則見 [data-rules.md]。
4. 依需要將專案 `active`↔`disabled`（啟停）。
5. 下游 [errorReports]：僅當專案為 `active` 時可新建回報單；客戶建單時從本模組取得可選專案與設備（見下方「客戶建單的可選清單」）。

發號與公司變更的交易要求見 [data-rules.md]「專案發號」；公司欄位須先完成 schema 核准，再進行 Prisma、Migration 與各環境初始化，文件修訂不表示已執行上述操作。

### 既有資料維護

1. 依 [permissions.md] 判斷查看與維護權限；可查看不代表可修改。編輯主檔只能改 `name`、`start_date`、`end_date`、`description`，須符合 [data-rules.md]；專案或所屬公司在任何狀態都可以編輯。`company_id`、`manager_user_id`、`status` 走下列專屬流程，`code` 不能手動修改。
2. 系統管理員變更客戶公司時，新公司須為 `active` 客戶公司（不得為內部公司），且專案底下不能有任何回報單（不分狀態）；通過後依新公司重新產生流水號與專案代碼。負責人無權變更公司。
3. 建立完成後，該案負責人或系統管理員可透過「可指派人員查詢」挑選並改派有效且具 manager 角色的使用者；直接更新 `manager_user_id`，不自動建立 handler 成員列。後續查看與維護權限依目前負責人或系統管理員身分判斷；專案成員身分不提供本模組的查看權限。
4. 設備可新增、修改、刪除，只可在原專案維護，不可移轉；已被任何回報單引用的設備不能刪除。成員可切換類型或解除指派，換人須先解除再新增；成員仍是該專案未結回報單的目前承接者時不能解除，須先改派該單。詳細限制見 [data-rules.md]。
5. 所屬公司不是 `active` 時，仍可編輯主檔、改派負責人、維護既有設備、切換成員類型與解除成員；只擋新建與啟用專案。

### 專案管理頁讀寫

公司候選由後端排除內部公司，保留 active／pending／disabled 客戶公司，只回 id、name、status。變更公司端點通過認證與最新帳號狀態檢查後先檢查角色，非 admin 回 403，不查專案。

列表依建立時間遞減、ID 遞增；關鍵字 trim 後為空視同未提供；非空則整串分別比對名稱或代碼，英文不分大小寫，不拆詞或跨欄位拼接。主檔、成員、設備獨立載入，失敗不得顯示為空清單；失敗區資料就緒前暫停該區操作。

建立專案、新增成員與新增設備成功均回 HTTP 201、data: null，不回新增物件；分別重查列表、成員或設備清單。列表與可指派人員查詢拒絕未知 query，回 400／INVALID_REQUEST。

寫入失敗保留輸入；成功後重查受影響區塊，若重查失敗，明確提示寫入成功，只重試讀取。manager 移交成功直接回列表。新增專案不做請求去重，結果不明時先查列表，不自動重送。

### 可指派人員查詢

1. 系統管理員或任一 manager 以參數指定查詢「成員候選」或「負責人候選」。
2. 成員候選只列 `handler`、`admin`；負責人候選只列 `manager`。兩者都只列有效使用者。
3. 結果只回人員 `id`、`name`、角色；不帶專案、不排除已在專案中的人。
4. 挑選後實際寫入仍依改派負責人或新增成員的驗證；重複加入由成員唯一性拒絕。

### 客戶建單的可選清單

1. 客戶查詢自己公司（`users.company_id`）底下 `active` 專案的名稱與設備。
2. 不回傳成員、負責人等其他專案資料。
3. 系統管理員建單時沿用全系統查看權限；實際建單驗證由 [errorReports] 負責。

### 通知

新增設備與指派成員不發送通知；專案啟用與停用不發送 LINE 通知。上述規則不限第一版，不預留這些操作的通知擴充；回報相關通知由 [errorReports] 負責。本模組其餘操作沿用不發送 LINE 通知的規則。

此處「指派成員」指將使用者加入專案成員清單，不是將回報單派給處理者；下方回報派工的小鈴鐺通知不受此不通知規則限制。

## 例外流程

| 情境 | 預期處理 |
| --- | --- |
| 負責人使用者無效、`disabled` 或非 manager 角色 | 拒絕建立／拒絕改派為該人 |
| manager 建立時指定他人為負責人 | 403／`FORBIDDEN`；建立時必須為自己，完成後才可改派 |
| 建立專案時帶 `status` | 不接受；一律建立為 `active` |
| 為 `pending`／`disabled` 公司建立專案，或啟用其底下專案 | 拒絕 |
| 建立或實際變更專案公司時選內部公司（含系統管理員） | 400／`PROJECT_COMPANY_NOT_ELIGIBLE` |
| `end_date` 早於 `start_date` | 拒絕 |
| 編輯主檔時修改 `code` | 拒絕；`code` 只在系統管理員變更公司時重新產生 |
| 系統管理員變更公司，但新公司不是 `active` | 拒絕 |
| 系統管理員變更公司，但專案已有任何回報單 | 拒絕；保留原公司與專案代碼 |
| 嘗試硬刪專案 | 拒絕（第一版不提供） |
| 專案為 `disabled` 時新建回報 | 由 [errorReports] 拒絕（見跨模組） |
| 專案為 `disabled` 時新增設備或成員 | 拒絕 |
| 刪除已被回報單引用的設備 | 拒絕 |
| 新增或編輯設備時，代碼與同專案其他設備重複 | 拒絕；不同專案可使用相同代碼 |
| 指派非 `handler`／`admin` 角色或非有效使用者為成員 | 拒絕 |
| 同一專案重複指派同一使用者為成員 | 拒絕（同專案同人至多一列） |
| 讓接單人同時兼任 handler／backup 或使用複合 type | 拒絕；每位成員僅有一種 type |
| 解除仍是該專案未結回報單目前承接者的成員 | 拒絕；須先改派該單（切換類型不受影響） |
| 非授權者維護他案 | 拒絕 |
| 非授權者查看或建立專案 | 拒絕（見 [permissions.md]） |
| 專案負責人嘗試變更客戶公司 | 拒絕；保留原公司與專案代碼 |
| 修改設備的 `project_id` 以移轉專案 | 拒絕 |
| 直接替換既有成員的 `user_id` 換人 | 拒絕；須解除原指派後再依新增流程處理 |

## 狀態變化

### 專案（`projects.status`）

第一版狀態僅啟用／停用（ENUM：`active`／`disabled`；見 [`projects` schema][projects-schema]）。

| ENUM | 說明 |
| --- | --- |
| `active` | 啟用；可新建回報；可新增設備／成員 |
| `disabled` | 停用；禁止新建回報及新增設備／成員；停用操作保留既有回報／設備／成員，主檔與既有設備／成員仍可依規則維護；既有回報處理由 [errorReports] 負責 |

#### 已確認的轉換（第一版）

| 從 | 到 | 條件／操作者 |
| --- | --- | --- |
| （新建） | `active` | 系統管理員或 manager 建立；所屬公司須為 `active`；不接受指定其他狀態 |
| `active` | `disabled` | 系統管理員，或該專案負責人 |
| `disabled` | `active` | 系統管理員，或該專案負責人；所屬公司須為 `active` |

第一版不提供刪除專案。不使用 `pending`／`processing`／`completed` 作為專案狀態；時程仍以 `start_date`／`end_date` 表達，`end_date` 不會使專案自動停用。

停用不自動關閉既有回報，也不取消原有查看權限。重新啟用後恢復新增資格，但各操作仍須通過授權及驗證，不自動建立回報或恢復已解除的成員指派。

### 設備與成員

- 無獨立狀態機；隨專案新增／調整。
- 專案 `disabled` 後：不可新增；既有列可查詢與維護（含刪除未被引用的設備、解除成員；見 [data-rules.md]）。

## 跨模組互動

- [errorReports]：回報依附專案／設備；專案須為 `active` 才可新建回報；設備須屬該專案；客戶建單的可選專案與設備由本模組提供。解除成員前須確認不是該專案未結回報單的目前承接者；變更公司前須確認專案沒有任何回報單；刪除設備前須確認沒有回報單引用。
- [lineAuth]／[orgMaintenance]：負責人與成員須為有效使用者；公司須為 `active` 才能新建或啟用專案。orgMaintenance 停用使用者、清空其公司或改角色前，會檢查本模組的負責人與成員身分：仍負責任何專案（包含 `disabled` 專案）時須先在本模組改派；仍是任何專案成員時須先在本模組解除。停用公司前，其底下專案須先在本模組全部停用。詳細拒絕條件見 [orgMaintenance 資料規則][orgMaintenance-data-rules]。
- [dataAnalytics]：依專案彙總。

### 接單與派工交接（摘要）

回報單受理、派工、狀態機、權限與 LINE 通知的完整規則見 [errorReports 流程][errorReports-flows]／[errorReports 權限][errorReports-permissions]。本節只摘要與專案成員 type 的關係，避免在本模組重複維護回報規則。

1. 專案接單人（`dispatcher`）先接取回報單，立即成為該單目前承接者（`accepter_id`）；未派工時，持續由自己處理。
2. 接單人可將該單指派給同專案的 handler 或 backup；指派完成後，被指派者直接承接，不須再次確認接單。
3. 該單目前承接者由接單人轉為被指派者。處理人員提示顏色依該單目前承接者呈現；接單人的專案成員 type 不因接取或派工而改變。
4. 原接單人派工後仍可查看該單及再次改派。
5. 派工通知是 Web 小鈴鐺通知，通知被指派人員，不是 LINE 訊息；待導入通知模組後串接。

新建與逾時未接單等 LINE 通知對象為專案接單人（不再通知 handler／backup）。本模組的專案成員指派或專案啟停仍不發送 LINE。

## 關聯文件

- [overview.md]：模組概覽。
- [data-rules.md]：資料規則。
- [permissions.md]：權限。
- [`projects` schema][projects-schema]：專案資料表。
- [lineAuth]：LINE 身分驗證（登入與綁定）。
- [orgMaintenance]：公司／人員。
- [orgMaintenance 資料規則][orgMaintenance-data-rules]：停用人員、改角色、停用公司的前提。
- [errorReports]：回報單。
- [errorReports 流程][errorReports-flows]：回報流程。
- [errorReports 權限][errorReports-permissions]：回報權限。
- [dataAnalytics]：統計。

[overview.md]: ./overview.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[projects-schema]: ../../schemas/projects.md
[lineAuth]: ../lineAuth/overview.md
[orgMaintenance]: ../orgMaintenance/overview.md
[orgMaintenance-data-rules]: ../orgMaintenance/data-rules.md
[errorReports]: ../errorReports/overview.md
[errorReports-flows]: ../errorReports/flows.md
[errorReports-permissions]: ../errorReports/permissions.md
[dataAnalytics]: ../dataAnalytics/overview.md
