# orgMaintenance — 資料規則

> 維護模組的資料規則草案。個別表欄位見 schema，本檔不重列型別／可空／預設／DB 約束。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策寫入 Key 生成函式 `generateBindingKey()` 的位置與介面，同日工程師重新核准。前一版本：2026-11-05 原 2026-11-04 公司顯示名稱版本已核准；本次依帶讀 DEC-009～DEC-022 修訂 Key 生成分工、驗證及解除綁定 refresh 撤銷；決策索引見 [API 決策][api-decisions]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍

orgMaintenance 維護的公司主檔，以及人員在維運面向的資料語意。  
與 [lineAuth] 分界：綁定成功後的首次 `status = 'active'`，以及重新綁定時依公司類型重設角色，由 lineAuth 寫入；本模組負責其後停用／再啟用與主檔欄位維運。

## 相關資料表

| 表                                    | Schema                                                                                   | 備註                                                                                       |
| ------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `companies`                           | [`companies` schema][companies-schema]                                                   | 公司主檔；含 `code`、`status`、`binding_key`；內部公司以固定 UUID 辨識，不新增公司類型欄位 |
| `users`（部分）                       | [`users` schema][users-schema]                                                           | 維運調整（停用／再啟用、角色、清空公司、名稱）                                             |
| `roles`（參照）                       | [`roles` schema][roles-schema]                                                           | 調整人員 `role_id` 時參照；第一版不做角色 CRUD                                             |
| `projects`、`project_members`（參照） | [`projects` schema][projects-schema]、[`project_members` schema][project-members-schema] | 停用公司、改角色、停用與清空公司前檢查                                                     |
| `project_reports`（參照）             | [`project_reports` schema][project-reports-schema]                                       | 檢查未結回報單                                                                             |

## 名詞

- **系統角色**：`users.role_id` 的值。客戶＝`user`、一般人員＝`handler`、專案負責人＝`manager`、分析人員＝`analyst`、系統管理員＝`admin`。
- **內部公司**：怡良電機本身。由種子資料預建，全系統只有一間；其他公司都是客戶公司。
- **未結回報單**：狀態為 `pending`、`processing`，或 `completed` 且仍可駁回的回報單。仍可駁回指 `complete_time` 起 24 小時內且 `reject_quota > 0`。
- **可用 admin**：`role_id = 'admin'`、`status = 'active'` 且 `company_id` 不是空的使用者。

## 內部公司辨識

2026-10-22 工程師確認：以固定公司 UUID 辨識內部公司，種子資料使用該 UUID 建立公司列；應用程式依集中維護的識別設定比對 `companies.id`。公司表不新增公司類型欄位。API 的 `isInternal` 由後端比對該 UUID 產生，不在 DB 儲存。

內部公司識別設定不由 API 接受或修改；透過 API 建立的公司仍為客戶公司。綁定角色判斷、公司停用檢查等需要辨識內部公司的地方使用同一識別依據。UUID 實際值、設定位置與種子資料欄位值見 [`companies` schema：內部公司辨識][companies-internal]；種子資料的執行與存在性檢查見[初始資料操作手冊][initial-data-runbook]。

## 欄位維運歸屬

| 對象                 | 建立／首次寫入                                                     | 其後維運                                                                      | 其他                                                                                                |
| -------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `users` 列           | [lineAuth]（含首次 `active`、綁定時 `company_id`、預設 `role_id`） | 本模組：`status` 停用／再啟用、`role_id`、`name`、把 `company_id` 清成 `NULL` | 重新綁定時的 `company_id` 與角色重設由 [lineAuth] 寫入                                              |
| `users.line_user_id` | [lineAuth]                                                         | 本模組禁止改寫                                                                | —                                                                                                   |
| `companies`          | 本模組（內部公司由種子資料建立）                                   | 本模組：`name`、`display_name`、`status`                                      | `code` 建立後不可修改；`binding_key` 於建立時依 [bindingCredentials] 規則自動產生，其後本模組不改寫 |
| `roles`              | 非本模組                                                           | 第一版本模組僅參照，不維護角色主檔                                            | —                                                                                                   |

## 驗證

公司名稱、公司顯示名稱與人員姓名均於 trim 後依 Unicode 碼點（例如 `Array.from(value).length`）計數；上限分別為 100／20／100 字，前後端須對齊（DEC-016）。

### 公司

- 公司名稱：前後端去除首尾空白後必填，最多 100 字，全系統唯一；重複由後端拒絕。
- 公司顯示名稱：前後端去除首尾空白後必填，1～20 字，允許重複；欄位對應見 [`companies` schema][companies-schema]。客戶公司與內部公司均適用，不依角色另設欄位或流程。
- 公司 `code`：建立時人工輸入，前後端均先去除首尾空白、將半形英文字母轉大寫，再驗證為 2～10 碼半形英文字母或數字；正規化後全系統唯一，重複由後端拒絕。建立後不可修改。schema 的欄位容量不取代本業務限制。
- `code` 與 `binding_key` 語意分離：維護公司代碼時不得把 `code` 當作綁定憑證使用或展示為 Key。
- 建立公司：一律寫入 `status = 'pending'`，不接受 `status`；由後端呼叫 `generateBindingKey()`，一併寫入非空、唯一的 `binding_key`（規則與函式位置見 [bindingCredentials]）；建立回應不帶 Key。
- 啟用公司（`pending`→`active`）：由專案負責人或系統管理員手動執行。
- `pending` 公司比照 `disabled`：不能綁定，也不能新建或啟用專案。
- 更新公司：可改 `name`、`display_name`；`code` 建立後不可修改。待啟用或停用中的公司仍可改這兩項名稱；狀態變更仍走原有啟用／停用／再啟用流程。
- 內部公司識別設定：API 不接受也不可修改；透過 API 建立的公司一律是客戶公司，依上方固定 UUID 辨識。
- 停用公司（`active` 或 `pending`→`disabled`）須同時符合下列條件，系統管理員也要遵守：
  - 底下所有專案都已停用。
  - 公司底下沒有未結回報單。
  - 不是內部公司。
- 再啟用公司（`disabled`→`active`）時沿用原有 `binding_key`，不重新產生或清空。

### 人員

- 人員姓名：前後端去除首尾空白後必填，最多 100 字，允許同名，不額外限制中文、英文或標點字元。
- 客戶與內部人員的 `users.name` 均只保存原始姓名，不寫入公司顯示名稱前綴；組合顯示與 JWT 更新行為由 [lineAuth 名稱資料規則][name-display-rules] 定義。
- 人員維護不得改寫 `line_user_id`（唯一約束見 [`users` schema][users-schema]）。
- 所屬公司：不能直接改到另一間公司，只能把 `company_id` 清成 `NULL`，要求本人重新綁定；公司的 `binding_key` 不動。重新綁定時依公司類型重設角色，由 [lineAuth] 負責。
- 角色須與公司類型一致：
  - 客戶公司的人只能是 `user`。
  - 內部公司的人只能是 `handler`、`manager`、`analyst` 或 `admin`。
  - `company_id` 為 `NULL` 時不能改角色。
  - 停用中的人員可以改角色。
- `role_id` 必須指向有效角色。
- 不因操作目標是本人就一律禁止改角色、停用或解除公司綁定；仍須通過交接及可用 admin 保護。後端須在同一交易內檢查並寫入，防止並行操作使系統失去所有可用 admin。
- 改角色、停用、清空公司時，符合下列任一條件即拒絕：

| 條件                                                                  | 改角色                          | 停用 | 清空公司 |
| --------------------------------------------------------------------- | ------------------------------- | ---- | -------- |
| 仍是任一專案的負責人，包括停用的專案                                  | 只擋改成非 `manager`            | 擋   | 擋       |
| 仍是任何專案的成員，不分專案是否停用                                  | 只擋改成 `manager` 或 `analyst` | 擋   | 擋       |
| 仍是未結回報單的目前承接者（`processing`，或 `completed` 且仍可駁回） | 只擋改成 `manager` 或 `analyst` | 擋   | 擋       |
| 操作後系統裡不剩任何可用 admin                                        | 擋                              | 擋   | 擋       |

- 承接者條件不含 `pending`：待接單的回報單尚無目前承接者。
- 客戶有未結回報單時，仍可停用該客戶。
- 人員所屬公司停用中，仍可再啟用該人員。
- 停用、變更 `role_id` 或解除公司綁定：須與撤銷該使用者所有有效 refresh **同成同敗**；撤銷由**本模組** repository 跨表更新 `refresh_tokens`（不呼叫 [lineAuth]；見 [lineAuth 流程][lineAuth-flows]）。業務授權另依 lineAuth middleware 查 DB 立即生效。

## 唯一性語意

- 公司名稱、公司代碼、非空 `binding_key`：見 [`companies` schema][companies-schema]。
- 使用者 `line_user_id`：見 [`users` schema][users-schema]。
- 內部公司：全系統只有一間，以集中設定的固定公司 UUID 辨識，種子資料使用同一 UUID 建立。

## 生命週期

- 公司：建立（一律 `status = 'pending'`，自動產生 `binding_key`）→ 啟用（`active`）→ 更新 `name`、`display_name`／停用／再啟用。`pending` 也可直接停用；不能改回 `pending`。第一版不提供硬刪。
- 公司設為 `disabled`：影響後續新綁定與該公司使用者業務登入（見 [lineAuth]）；不清既有使用者 `company_id`、專案列或公司列上的 `binding_key`。manager、admin 仍可透過維護列表查看停用中公司的 Key（見 [permissions.md]）。
- 人員：由 [lineAuth] 綁定建立且首次為 `active` 後，本模組可改 `name`、改角色、清空公司、停用、再啟用。停用、變更 `role_id` 或解除公司綁定時由本模組撤銷 refresh（同成同敗）。`status` 只接受 `active` 或 `disabled`。第一版不提供硬刪人員。
- `binding_key` 存放於 `companies` 列；產生規則見 [bindingCredentials]，維護後端直接查 DB 提供 manager、admin 查看，不呼叫憑證模組 API。第一階段 Key 建立後不變，不影響已綁定的帳號；輪替、撤銷與清空已綁定帳號延到第二階段。
- 列變更之操作者與時間依基礎四欄記錄；不另寫 [accessRecords]。

## 狀態機

- 使用者與公司允許轉換見 [flows.md]；本檔不另行定義。
- 僅 `companies.status = active` 可供帳號綁定；第二階段憑證排程也只處理 `active` 公司。

## 跨表一致性

- 使用者的 `company_id`、`role_id` 有值時必須對應存在的公司與角色。
- 使用者角色與所屬公司類型須一致（見上方「人員」）。
- 停用公司、改角色、停用與清空公司前，須檢查專案、專案成員與回報單（見上方「驗證」）。
- 公司／人員硬刪不在第一版範圍；無需定義級聯刪除策略。

## 列表資料與查詢

列表查詢沿用 2026-11-03 定版規則，並依 2026-11-04 DEC-003～DEC-006 補齊 Key 投影、編輯欄位與搜尋語意；介面詳見 [API Contract]。先前公司顯示名稱任務跳過 Contract，不代表本次仍不撰寫。

- 維持公司、客戶端人員、內部人員三個頁籤，不新增未綁定人員頁籤。
- 公司清單以公司資料呈現；客戶端人員的角色為 `user`，其餘四種內部角色歸入內部人員。
- `company_id = NULL` 的人員依保留角色列於原類型清單；客戶端人員的公司顯示「未綁定」，內部人員顯示未綁定狀態。未綁定時可編輯姓名、停用／再啟用，不可改角色、指定公司或再次解除公司綁定。重新綁定後依新公司與重設後角色重新歸類。
- 客戶端人員列表移除綁定時間，本畫面不要求該欄位，不以帳號建立時間代替。
- 內部人員最近登入：取最近一次成功登入時間，不含登入失敗、Token 換票或一般 API 請求；沒有成功紀錄時為空，畫面顯示 `—`。資料來源為登入紀錄的成功事件；由查詢層依此彙整，不增加 `users` 欄位。
- 日期時間依[共用規範]傳遞含時區的 ISO 8601，Web 以台北時間 `YYYY/MM/DD HH:mm` 顯示。
- 列表搜尋由後端執行：公司查名稱／代碼；客戶端人員查姓名／公司名稱；內部人員查姓名／畫面角色名稱。關鍵字去除首尾空白後，整串對各指定欄位做不區分英文大小寫的部分比對，任一欄位符合即可；不拆詞、不跨欄位拼接，空值表示不篩選，不加入公司顯示名稱或 Key。角色搜尋支援維護畫面的中文對照，不以角色表參考中文列直接代替。參數命名見已核准 Contract。
- 三種列表使用 `page`、`pageSize`，預設第 1 頁、每頁 10 筆，上限 100 筆；參數驗證與結果格式沿用[共用規範]，不另訂寬鬆解析方式。
- 預設依建立時間由新到舊，同時間再依 ID 排序作為穩定次序。切換頁籤、修改搜尋條件或每頁筆數時回到第 1 頁。
- 本輪 Web 僅以示範資料模擬查詢、排序與分頁，並非已完成後端搜尋或存取控制。
- 公司列表由維護後端直接取得 Key，manager、admin 皆可查看／複製，不新增跨憑證模組的 API 串接；建立公司回應仍不帶 Key。
- 客戶／內部人員共用查詢 API，以必填 `type=customer` 或 `type=staff` 區分，無預設或 all；省略回 400／INVALID_REQUEST。兩種列表關鍵字參數為 `keyword`（DEC-012／020）。列表包含該表單可編輯欄位，直接帶入編輯，不另設單筆詳情查詢；仍須在更新時重新檢查 DB。

## 更新與並行語意

- 一般更新只傳異動欄位，省略者保留，不以 `null` 清空必填名稱、角色或狀態；公司綁定只由獨立解除操作清空。
- query／body 的未知欄位整筆拒絕，沿用共用 400／INVALID_REQUEST；禁止更新欄位不因傳入原值而變成可接受。傳輸細節見 [共通契約]。
- 公司名稱／人員 PATCH 至少提供一個可更新欄位，空物件回 400／INVALID_REQUEST（DEC-013）；提供合法欄位且正規化後全部與最新值相同時，回 200、data: null，不異動稽核或觸發副作用，仍須通過適用驗證（DEC-017）。解除綁定 body 可省略或為空物件（DEC-018）。
- 人員表單同次修改姓名、角色、狀態時，全部驗證及寫入全成全敗；需要的 refresh 撤銷與人員更新同一交易，不能姓名成功但角色失敗。
- 公司／人員已是目標啟停狀態時，合法且仍有權限的重送回 200，不再次異動稽核或觸發副作用。解除已未綁定人員仍拒絕，不適用這項重送政策。
- 同欄位以最後成功寫入者為準，首版不增加版本比對。最後可用 admin、交接與停用前提仍須以最新 DB 在寫入交易內保護，不能因這項政策允許不合法狀態。

## 公司顯示名稱與維護畫面

- 公司頁籤的表格在「公司名稱」右側新增「公司顯示名稱」，原有公司代碼、金鑰、狀態、啟用中專案與操作欄位依序保留；金鑰可見範圍依本次修訂的 [permissions.md]，manager、admin 皆可查看／複製。
- 新增、編輯公司表單均在公司名稱之後提供「公司顯示名稱」輸入欄位，標示必填並說明最多 20 字；編輯時帶入現有值。輸入驗證依上方「公司」規則。
- 維護權限沿用公司名稱：專案負責人與系統管理員可查看及編輯全部公司的顯示名稱，包含內部公司；不新增人員專用顯示名稱欄位。
- 窄螢幕依既有表格水平捲動方式呈現新增欄位，不因欄位增加而移除原有資訊；表單沿用既有響應式排列。
- 示例：公司名稱為「台灣積體電路製造股份有限公司」、公司顯示名稱為「台積電(台南)」，兩欄分別呈現。此為示例資料，不是正式公司種子資料。
- 使用者綁定時仍只輸入自己的姓名；內部人員使用其內部公司的顯示名稱，資料來源與流程相同。前端可在需要的位置組合顯示名稱，不要求這次全面改寫所有頁面，詳見 [lineAuth 名稱資料規則][name-display-rules]。
- 本次不擴充搜尋欄位，公司仍查名稱／代碼。公司與人員傳輸介面見已核准 Contract；Endpoint、DTO 與錯誤對應已依 DEC-019／021／022 確認，本修訂版已於 2026-11-05 經工程師核准。登入名稱資料的 JWT claim 與登入 Contract 不在本次修訂範圍。

## 解除公司綁定

- 操作名稱統一為「解除公司綁定」；將人員 `company_id` 清為 `NULL`，並依下列交易規則撤銷 refresh，不變更其他人員業務欄位。
- 保留帳號、`line_user_id`、姓名、角色、狀態與歷史案件；不刪除 LINE 身分，不修改公司的 Key。
- 須通過既有交接與最後一位可用 admin 檢查。清空公司依 DEC-014，須由本模組 repository 在同一交易內撤銷該人所有有效 refresh（revoked_at 為 NULL 且 expires_at 大於當下），與清空公司全部成功或全部回滾；任一步失敗回 500／INTERNAL_SERVER_ERROR。受保護 API 仍依最新公司綁定狀態授權，撤銷 refresh 不改寫既有 access。
- 完成後要求本人重新輸入公司金鑰；重新綁定與依公司類型重設角色由 [lineAuth] 負責。

## 關聯文件

- [初始資料操作手冊][initial-data-runbook]：種子資料與第一位系統管理員。
- [overview.md]：模組概覽。
- [flows.md]：流程與狀態轉換。
- [permissions.md]：權限。
- [`companies` schema][companies-schema]：資料表結構。
- [`roles` schema][roles-schema]：資料表結構。
- [`users` schema][users-schema]：資料表結構。
- [`projects` schema][projects-schema]、[`project_members` schema][project-members-schema]、[`project_reports` schema][project-reports-schema]：前提檢查參照的資料表。
- [lineAuth]：綁定、重新綁定與首次啟用；登入／middleware。
- [lineAuth 流程][lineAuth-flows]：登入／綁定與撤銷 refresh 交接。
- [lineAuth 名稱資料規則][name-display-rules]：公司顯示名稱與人員姓名的顯示及 JWT 更新方式。
- [bindingCredentials]：憑證生命週期。
- [bindingCredentials 資料規則][bindingCredentials-data-rules]：憑證資料規則。
- [projectManagement]：專案、負責人與可指派人員。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[permissions.md]: ./permissions.md
[companies-schema]: ../../schemas/companies.md
[companies-internal]: ../../schemas/companies.md#內部公司辨識
[initial-data-runbook]: ../../runbooks/initial-data.md
[roles-schema]: ../../schemas/roles.md
[users-schema]: ../../schemas/users.md
[projects-schema]: ../../schemas/projects.md
[project-members-schema]: ../../schemas/project_members.md
[project-reports-schema]: ../../schemas/project_reports.md
[lineAuth]: ../lineAuth/overview.md
[lineAuth-flows]: ../lineAuth/flows.md
[name-display-rules]: ../lineAuth/data-rules.md#名稱資料與前端顯示
[bindingCredentials]: ../bindingCredentials/overview.md
[bindingCredentials-data-rules]: ../bindingCredentials/data-rules.md
[projectManagement]: ../projectManagement/overview.md
[accessRecords]: ../accessRecords/overview.md
[共用規範]: ../../project/conventions.md

[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策

[API Contract]: ../../api-contracts/orgMaintenance/README.md
[共通契約]: ../../api-contracts/orgMaintenance/common.md
