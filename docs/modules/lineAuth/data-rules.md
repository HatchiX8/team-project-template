# lineAuth — 資料規則

> LINE 身分驗證模組（登入、綁定、access／refresh JWT）的資料規則草案。
>
> **文件狀態：已核准。**

## 適用範圍

lineAuth 登入、綁定、Token 與 middleware 授權所使用的資料表與業務資料規則；跨表共用規則見 [`apps/server/docs/database.md`][database-docs]。

`binding_key` 生命週期見 [bindingCredentials]、[ADR-0003]。`fail_reason` 見 [accessRecords]。本模組不以 Redis 存放登入 Session。

## 主表與副表

| 類型 | 表               | Schema                                           | 說明                                                                                             |
| ---- | ---------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| 主表 | `users`          | [`users` schema][users-schema]                   | 登入對應與綁定建立的系統使用者                                                                   |
| 副表 | `refresh_tokens` | [`refresh_tokens` schema][refresh-tokens-schema] | refresh JWT 底帳                                                                                 |
| 副表 | `roles`          | [`roles` schema][roles-schema]                   | 綁定時的預設／重設角色與授權讀取                                                                 |
| 副表 | `companies`      | [`companies` schema][companies-schema]           | 綁定與可登公司；內部公司以固定 UUID 比對 `companies.id`（見 [內部公司辨識][companies-internal]） |

- 內部與客戶使用同一套 `binding_key`；不另設內部代碼。內部公司由種子資料預建、全系統只有一間。
- [`roles` schema][roles-schema] 列出的五筆角色由種子資料建立；執行方式見[初始資料操作手冊][initial-data-runbook]。
- 不使用密碼欄位；身分依 `line_user_id`。
- access JWT 不寫入資料表。
- 停用或維運改角色時對 `refresh_tokens` 的撤銷寫入，由 [orgMaintenance] 執行；第二階段憑證輪替／撤銷清綁定時由 [bindingCredentials] 執行；均非本模組 repository。重新綁定時一律撤銷 refresh，由本模組執行。

## Token 規則

### access JWT

- 格式：JWT；效期 5 分鐘。
- 存放：僅前端記憶體；重整後須靠 refresh 換票或重新登入。
- 必要聲明：能識別使用者主體（如 `user_id`），並包含公司顯示名稱與使用者原始姓名，資料來源見下方「名稱資料與前端顯示」。JWT 不得作為停用／角色／公司的唯一真相——授權時須查 DB。
- Token 內容只供 Server 使用，前端不解析，見[登入 API：access token 內容][login-access-token]。
- 簽章無效或過期：middleware 回應 401（可換票重試）。

### refresh JWT

- 格式：JWT；效期 3 天（自每次登入成功寫入的 `expires_at` 起算；使用中不延長）。
- Cookie：httpOnly（及專案約定之 Secure／SameSite）；瀏覽器自動攜帶至換票與登出 API。
- DB：[`refresh_tokens.refresh_token`][refresh-tokens-schema] 存憑證 hash；cookie 放完整 JWT。
- 有效列：`revoked_at` 為 `NULL` 且 `expires_at` 大於當下。
- 每次登入成功：新建一列並換發 cookie；不撤銷同一 `user_id` 的其他有效列（允許多台裝置同時登入，不限筆數）。
- 換票：驗證 JWT 簽章與效期，且 hash 命中 DB 有效列後，確認使用者仍可登，再簽發新 access；不修改該列 `expires_at`、不因換票新建 refresh。
- 登出：cookie 的 hash 命中有效列時，只撤銷該列（寫 `revoked_at`），不撤銷同一使用者的其他列，並清除 cookie；步驟與例外見 [flows.md]「登出」。
- 停用、維護解除公司綁定、變更 `role_id`、重新綁定（不論角色是否有變），或第二階段憑證輪替／撤銷清 `company_id` 時：由對應模組將該使用者有效 refresh 全部撤銷（寫 `revoked_at`），並與觸發寫入同成同敗。
- 第一階段沒有憑證輪替／撤銷（Key 建立後不變），不因此撤銷 refresh；[orgMaintenance] 解除公司綁定則依 DEC-014 在同一交易內撤銷該人所有有效 refresh，與清空 `company_id` 全部成功或全部回滾。撤銷失敗不能宣告解除成功；middleware 仍須查 DB 拒絕未綁定者，不能以 refresh 撤銷取代 access 授權檢查。

## 名稱資料與前端顯示

本節為公司顯示名稱與人員姓名的傳遞及組合規則來源；公司欄位結構見 [`companies` schema][companies-schema]，輸入驗證與維護方式見 [orgMaintenance 資料規則][company-data-rules]。

| access JWT 名稱資料 | 資料來源                                      | 語意                                     |
| ------------------- | --------------------------------------------- | ---------------------------------------- |
| 公司顯示名稱        | 使用者目前所屬公司的 `companies.display_name` | 例如「台積電(台南)」或內部公司的顯示名稱 |
| 使用者姓名          | `users.name`                                  | 使用者原始姓名，例如「王小明」           |

- 客戶與內部人員共用相同欄位及流程。內部人員使用其內部公司的顯示名稱與自己的原始姓名，不另新增內部人員專用顯示名稱欄位。
- 登入、首次綁定、重新綁定與 refresh 換票，每次簽發 access JWT 都從資料庫取得當次最新的兩項名稱，不沿用舊 access JWT 的名稱資料。重新綁定時沿用原始姓名，改取新公司的顯示名稱。
- 前端從登入、綁定與換票 API 回應的 `user` 讀取兩項名稱，不解析 access JWT；重新整理頁面後，透過換票 API 取回。欄位見[登入 API][login-contract]。
- 前端可將兩項資料組合為「公司顯示名稱-使用者姓名」，例如 `台積電(台南)-王小明`；分隔符號為半形 `-`，不加引號。公司前綴不寫回 `users.name`，也不另存組合後的名稱。
- 不限定前端在哪些位置使用或是否組合顯示；本次不要求全面修改頁首、人員列表、報修人等所有頁面。
- 名稱更新不會改寫已簽發的 JWT；前端下次收到登入、綁定或換票 API 回應的 `user` 後才反映新名稱。名稱資料僅供顯示，授權仍依 middleware 查詢的最新 DB 狀態。
- 綁定時，使用者仍只輸入姓名；公司顯示名稱由後端依金鑰解析出的公司取得，不由使用者指定。refresh JWT 維持 httpOnly cookie 的既有用途。

## 驗證

### 登入／發票

- 必須取得有效 LINE 識別（見 [flows.md] 身分失敗分類）。
- 判斷順序與引導首次／重新綁定見 [flows.md]「正常流程（登入）」。
- 完成發票條件：`users.status = 'active'`、`company_id` 非空、所屬公司 `status = 'active'`、`line_user_id` 一致。成功時觸發成功 `login_records`；寫入失敗不阻斷發票與回應（見 [accessRecords]）。
- `disabled`：拒絕並寫 failed `login_records`。
- 尚無列或 `company_id` 為 `NULL`（且非 `disabled`）：不發票；區分引導；不寫 `login_records`。

### middleware（受保護 API）

- 驗 access JWT；失敗 → 401（可換票）。
- 通過後查 DB：使用者須可登（同上）；以當下 `role_id` 做權限。
- DB 不可登：回 403，不得觸發自動換票重試；錯誤碼見[登入 API][protected-rejection]。

### 綁定前查詢公司

- 請求須含 LINE 身分憑證與 `binding_key`。
- 可查詢對象：尚無 `users` 列，或 `active` 且 `company_id` 為 `NULL`。
- 公司比對方式與「公司可綁」條件同綁定，見「跨表一致性」；不檢查預設角色。
- 回傳公司 ID、公司名稱、公司顯示名稱、身分（客戶或內部）與綁定金鑰；不回傳角色或其餘公司欄位。公司顯示名稱供前端需要時呈現，不代表綁定前已取得業務 access JWT。
- 只讀取，不寫入任何資料表，也不寫 `login_records`。
- 查詢結果不保存；送出綁定時重新驗證 `binding_key`，以送出當下的資料為準。

### 綁定／重新綁定

- 請求須含 LINE 身分憑證；首次另須 `binding_key` 與 `name`，重新僅須 `binding_key`。同一對入口 API，由 Server 依 DB 狀態分支：尚無列走首次；`active` 且 `company_id` 為 `NULL` 走重新；已可登入卻呼叫綁定 API 則拒絕，應走登入。LIFF ID token 與綁定資料在同一請求提交。
- 首次 `name`：trim 後非空且長度 ≤ 100（對齊 schema），只保存原始姓名，不加公司前綴；重新綁定不改 `name`。
- `binding_key` 明文等值，區分大小寫（比對方式見 [flows.md]「公司解析約定」）；公司可綁條件見「跨表一致性」。
- 新建使用者：`create_id`＝自己的 `id`；`status = 'active'`；`role_id` 依公司類型：內部公司為 `'handler'`，客戶公司為 `'user'`；與發票同成同敗。成功 `login_records` 必須觸發；寫入失敗不阻斷主流程、不回滾已成功的綁定與發票（見 [accessRecords]）。
- 重新綁定可換公司，並依公司類型重設 `role_id`：
  - 客戶公司：改成 `'user'`。
  - 內部公司：原本是 `'user'` 的改成 `'handler'`；原本是 `'handler'`、`'manager'`、`'analyst'`、`'admin'` 的保留。
  - 不論角色是否有變，一律在同一操作內撤銷該使用者所有有效 refresh，與 `users` 更新同成同敗（解除公司綁定時通常已撤銷，此為保險）。
  - 不檢查重設後的角色是否存在於 `roles`，不以「預設角色不存在」拒絕。
  - `users` 更新與發票同成同敗。成功 `login_records` 必須觸發；寫入失敗不阻斷主流程（見 [accessRecords]）。
- 綁定驗證失敗不寫 `login_records`（LINE 身分驗證失敗除外）。

## 唯一性語意

- `line_user_id` 對應至多一個 `users`（見 schema）。
- `refresh_tokens.refresh_token`（hash）唯一（見 schema）。
- 同一使用者可有多筆 refresh 列，且可同時有多筆有效列（每台登入的裝置各一筆）；不限制有效列數量。

## 生命週期

- 首次／重新綁定成功或純登入成功：寫入／更新 `users` 後發票（access＋refresh），並寫成功 `login_records`。`users` 與 Token 同成同敗；`login_records` 寫入失敗不阻斷主流程、不回滾已成功的發票（見 [accessRecords]）。
- access 過期：401 → 換票或重新登入。
- refresh 過期或已撤銷：換票失敗 → 重新登入後才發新 refresh。
- 登出：撤銷 cookie 對應的 refresh 並清除 cookie；`users` 不變，重新登入後才發新 refresh。
- 停用／維運改角色／解除公司綁定：由 [orgMaintenance] 撤銷 refresh；重新綁定：由本模組一律撤銷 refresh；middleware 查 DB 立即套用。
- `company_id` 變成 `NULL`：第一階段只有系統管理員在 [orgMaintenance] 清空並同一交易撤銷所有有效 refresh，本人須重新綁定；第二階段另有 [bindingCredentials] 輪替／撤銷清綁定（並撤銷 refresh）。

## 狀態機

- 無獨立狀態機；見 [flows.md]。
- 是否已綁定以 `company_id` 是否為 `NULL` 表達。
- 內部公司以固定 UUID 比對 `companies.id` 辨識（見 [內部公司辨識][companies-internal]）；其餘為客戶公司。
- 是否可續登以有效 refresh 列表達；是否可呼叫業務 API 以未過期 access 通過 middleware（含 DB 檢查）表達。

## 跨表一致性

- 綁定寫入的 `company_id` 必須為 `binding_key` 驗證通過的公司。
- 公司可綁：存在、`binding_key` 非空且與輸入完全相同（區分大小寫）、`status = 'active'`。
- 角色可綁（僅首次）：依公司類型的預設角色存在（內部公司 `roles.id = 'handler'`，客戶公司 `roles.id = 'user'`）。重新綁定不檢查目標角色是否存在。
- 綁定後角色須與公司類型一致：客戶公司為 `user`；內部公司為 `handler`、`manager`、`analyst` 或 `admin`（與 [orgMaintenance] 一致）。
- `refresh_tokens.user_id` 必須指向存在的 `users.id`。

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：流程。
- [permissions.md]：權限。
- [`users` schema][users-schema]：使用者。
- [`refresh_tokens` schema][refresh-tokens-schema]：refresh 底帳。
- [`roles` schema][roles-schema]：角色。
- [`companies` schema][companies-schema]：公司。
- [bindingCredentials]：憑證生命週期；第二階段清綁定與撤銷 refresh 寫入。
- [ADR-0003]：第二階段 180 天刷新與已綁定帳號影響。
- [`apps/server/docs/database.md`][database-docs]：基礎四欄。
- [orgMaintenance]：維運、清空 `company_id` 與撤銷 refresh 寫入。
- [orgMaintenance 資料規則][company-data-rules]：公司顯示名稱的驗證與維護畫面。
- [accessRecords]：登入稽核。
- [系統架構 — 身分驗證][architecture-auth]：總覽。

[login-contract]: ../../api-contracts/lineAuth/login.md
[login-access-token]: ../../api-contracts/lineAuth/login.md#access-token-內容
[protected-rejection]: ../../api-contracts/lineAuth/login.md#受保護-api-的帳號狀態拒絕
[overview.md]: ./overview.md
[flows.md]: ./flows.md
[permissions.md]: ./permissions.md
[users-schema]: ../../schemas/users.md
[refresh-tokens-schema]: ../../schemas/refresh_tokens.md
[roles-schema]: ../../schemas/roles.md
[companies-schema]: ../../schemas/companies.md
[companies-internal]: ../../schemas/companies.md#內部公司辨識
[initial-data-runbook]: ../../runbooks/initial-data.md
[bindingCredentials]: ../bindingCredentials/overview.md
[ADR-0003]: ../../decisions/ADR-0003-binding-key-refresh-180-days.md
[database-docs]: ../../../apps/server/docs/database.md
[orgMaintenance]: ../orgMaintenance/overview.md
[company-data-rules]: ../orgMaintenance/data-rules.md
[accessRecords]: ../accessRecords/overview.md
[architecture-auth]: ../../project/architecture.md#身分驗證
[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策
