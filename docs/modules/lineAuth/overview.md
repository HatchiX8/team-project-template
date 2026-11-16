# lineAuth（LINE 身分驗證）

> 說明以 LIFF 登入本系統、公司綁定，以及 access／refresh JWT 雙 Token 的目的、責任、邊界與上下游。
>
> **文件狀態：已核准。**

## 適用範圍

- 適用：以 LIFF 取得 LINE 身分、對應或建立系統使用者、綁定前以 `binding_key` 查詢公司、公司綁定／重新綁定（含依公司類型寫入或重設角色）、簽發 access／refresh JWT、換票、登出、受保護 API 的 middleware 授權檢驗、建立與更換圖文選單、依綁定狀態切換圖文選單。
- 不適用：公司主檔維護與清空 `company_id`（見 [orgMaintenance]）、`binding_key` 產生、查看與第二階段輪替／撤銷（見 [bindingCredentials]）、登入紀錄欄位與 `fail_reason` 代碼本體（見 [accessRecords]）、Messaging API Webhook／推播（圖文選單的建立、更換、連結與取消除外）、以 Redis 存放登入 Session（本模組不採用）。

## 目的

讓外部客戶與內部人員透過 LINE 登入本系統（第一階段 App 內與瀏覽器都使用 LIFF，LINE Login 授權碼流程未來需要時再新增）；未綁定或須重新綁定時，以同一套公司綁定憑證（`binding_key`）完成綁定。內部人員綁定到內部公司（種子資料預建、全系統只有一間），客戶綁定到客戶公司；不另設「內部代碼」機制。登入態以 access JWT（前端記憶體、5 分鐘）與 refresh JWT（httpOnly cookie、資料庫底帳、3 天）維護，允許多台裝置同時登入。

第一階段（第一版）`company_id` 唯一會變成 `NULL` 的情況，是系統管理員在 [orgMaintenance] 清空，要求本人重新綁定；`binding_key` 第一階段建立後不變，不影響已綁定的帳號。

## 責任

- 經 LIFF 取得有效 LINE 使用者識別（對應 [`users.line_user_id`][users-schema]）：前端提交 ID token，綁定時同一請求一併送 `binding_key`，首次另送 `name`；Server 驗證 ID token 並解析 `line_user_id` 後，於同一請求完成後續登入或綁定判斷。從瀏覽器開啟時，前端以 `liff.login()` 導向 LINE 登入頁取得身分。步驟見 [flows.md]「取得 LINE 身分」。
- 對應既有使用者或引導綁定。登入判斷順序見 [flows.md]「正常流程（登入）」與 [permissions.md]。
- 處理綁定與重新綁定（含驗證當前 [`companies.binding_key`][companies-schema]、確認公司可綁）。首次與重新綁定共用同一對入口 API，依 DB 狀態分支；請求須同時攜帶 LINE 身分憑證與綁定資料（見 [flows.md]）。
- 綁定前查詢公司：使用者先通過 LINE 身分驗證，再以 `binding_key` 查出公司 ID、公司名稱、公司顯示名稱、身分（客戶或內部）與綁定金鑰供確認；只讀取，不寫 `login_records`，第一階段不限制次數。送出綁定時仍重新檢查全部條件，見 [flows.md]「綁定前查詢公司」。
- 首次綁定：使用者填寫名稱寫入 `name`（trim 後非空且長度 ≤ 100，對齊 [`users` schema][users-schema]）；建立 `users` 時 `create_id` 等於該列自己的 `id`；依公司類型寫入預設角色：綁到內部公司寫 `role_id = 'handler'`，綁到客戶公司寫 `role_id = 'user'`；綁定成功後 `status` 必須為 `'active'`。建使用者與發票須同成同敗。成功 `login_records` 必須觸發；寫入失敗不阻斷主流程、不回滾已成功的綁定與發票（見 [accessRecords]）。
- 重新綁定：對象為 `status = 'active'` 且 `company_id` 為 `NULL`（第一階段來源為系統管理員在 [orgMaintenance] 清空）；不要求再填 `name`；可依通過驗證的 `binding_key` 換公司；依公司類型重設角色（規則見 [flows.md]「正常流程（重新綁定）」）；不論角色是否有變，一律撤銷該使用者所有有效 refresh，與 `users` 更新同成同敗；`users` 更新與發票須同成同敗。成功 `login_records` 必須觸發；寫入失敗不阻斷主流程（見 [accessRecords]）。
- 業務登入成功條件：`status = 'active'`、`company_id` 非空、所屬公司 `status = 'active'`，且 LINE 身分與 `line_user_id` 一致；通過後簽發 access JWT（前端記憶體，5 分鐘；含使用者主體、公司顯示名稱與原始姓名，不得作為停用／角色／公司的唯一真相）與 refresh JWT（httpOnly cookie；[`refresh_tokens`][refresh-tokens-schema] 存 hash 底帳，3 天）。每次登入成功皆新建一筆 refresh，不撤銷該使用者其他裝置的有效列。不提供「登出所有裝置」；遺失裝置由系統管理員停用帳號處理（見 [flows.md]「遺失裝置的處理」）。
- 名稱資料：客戶與內部人員沿用相同欄位及流程，每次簽發 access JWT（含首次／重新綁定及換票）都讀取最新公司顯示名稱與原始姓名；前端自行決定使用位置與是否組合，不把前綴寫回人員姓名。詳細規則集中於 [data-rules.md]「名稱資料與前端顯示」。
- 提供「重新產短期 token」換票：須驗證 refresh JWT 簽章與效期，且 cookie 值之 hash 對應 DB 有效列；對應使用者仍須滿足可登條件；只簽發新 access，不延長／旋轉 refresh。
- 提供登出：撤銷 refresh cookie 對應的那一筆並清除 cookie；不寫 `login_records`，也不切換圖文選單（見 [flows.md]「登出」）。
- 受保護 API 的授權 middleware：檢驗 access JWT；過期或無效回 401（前端可換票重試）。通過後查 DB：須可登，並以當下 `role_id` 供業務權限。DB 顯示不可登時，不得使用與 access 無效相同、以致前端自動換票重試的語意。
- 不負責在停用或維運改角色時寫入 `refresh_tokens` 撤銷；該寫入由 [orgMaintenance] 在其 repository 跨表執行，並與觸發寫入同成同敗（見 [flows.md]）。本模組定義 refresh 有效語意與登入／換票／middleware 行為；重新綁定時一律撤銷 refresh，屬本模組寫入。
- 登入成功與（符合條件的）登入失敗必須觸發 [accessRecords] 寫入 `login_records`；`fail_reason` 由該模組負責。已提交 LINE 憑證但 ID token 驗證失敗，或 LINE 端錯誤／逾時以致無法得到 `line_user_id` 時，登入與綁定請求都寫 failed。引導綁定、其他綁定驗證失敗、換票（refresh 換發 access）、以及僅請求格式無效（尚未形成 LINE 驗證嘗試）不寫 `login_records`。`login_records` 寫入失敗不阻斷登入或綁定主流程（見 [accessRecords]）。
- 依綁定狀態切換圖文選單：Server 啟動時自動建立或更換選單；綁定成功與登入發票時，依公司類型連結客戶選單或內部選單；登入結果為已停用或需要重新綁定時取消連結；公司非 `active` 時不取消。LINE API 失敗不影響登入與綁定結果（見 [flows.md]「圖文選單切換」）。
- 不負責：把 `users.company_id` 清成 `NULL`（第一階段僅 [orgMaintenance]；第二階段憑證輪替／撤銷時由 [bindingCredentials] 執行）；停用／再啟用／維運指派角色本體（見 [orgMaintenance]）。

## 主表與副表

| 類型 | 表                                        | 說明                                                                                                                          |
| ---- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 主表 | [`users`][users-schema]                   | 登入對應與綁定建立的系統使用者                                                                                                |
| 副表 | [`refresh_tokens`][refresh-tokens-schema] | refresh JWT 底帳（hash、效期、撤銷）                                                                                          |
| 副表 | [`roles`][roles-schema]                   | 綁定時參照預設角色 `user`／`handler`；middleware 授權讀取 `role_id`                                                           |
| 副表 | [`companies`][companies-schema]           | 綁定與登入時解析所屬公司；公司須為 `active`；內部公司以固定 UUID 比對 `companies.id`（見 [內部公司辨識][companies-internal]） |

`login_records` 不屬本模組副表（見 [accessRecords]）。access JWT 不落庫、不進 Redis。

## 邊界與不負責事項

- 負責：LIFF 身分取得與驗證、綁定／重新綁定（含依公司類型寫入或重設角色，以及重新綁定時撤銷 refresh）、access／refresh 簽發與換票、登出、middleware 授權檢驗、refresh 有效語意、圖文選單的建立、更換、依綁定狀態連結與取消。
- 不負責：`binding_key` 產生／查看／保管／格式與第二階段輪替（見 [bindingCredentials]）；清空 `company_id`、帳號停用／再啟用／維運指派角色本體，以及停用／維運改角色／解除公司綁定時對 `refresh_tokens` 的撤銷寫入（見 [orgMaintenance]）；第二階段輪替／撤銷時清 `company_id` 與伴隨的 refresh 撤銷（見 [bindingCredentials]）；Messaging API Webhook／推播；`login_records` 欄位與 `fail_reason` 本體；以 Redis 維護登入 Session。

## 主要角色

| 角色                                             | 與本模組的關係                                                                                                                       |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| 未綁定 LINE 使用者（尚無 `users` 列）            | 取得 LINE 身分後可發起首次綁定；完成前不得持有有效業務 access；登入回「需要首次綁定」、不寫 `login_records`                          |
| 須重新綁定（`active` 且 `company_id` 為 `NULL`） | 第一階段因系統管理員在 [orgMaintenance] 清空 `company_id` 而產生；登入回「需要重新綁定」、不寫 `login_records`；須重新綁定後才能發票 |
| 已綁定且 `active`、公司亦 `active`               | 登入後持有 access（記憶體）與 refresh（cookie）                                                                                      |
| 停用使用者（`disabled`）                         | 拒絕登入與綁定；既有 refresh 由 [orgMaintenance] 停用時撤銷                                                                          |
| 所屬公司已 `disabled`                            | 不可完成業務登入（middleware／登入皆拒）                                                                                             |
| 系統管理員                                       | 停用／改角色／清空 `company_id` 見 [orgMaintenance]；停用、改角色或解除公司綁定時於該模組一併撤銷 refresh                            |

## 上下游

| 方向 | 模組／系統                                               | 說明                                                                                                                   |
| ---- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 上游 | LINE LIFF                                                | 提供 LINE 使用者識別                                                                                                   |
| 下游 | [orgMaintenance]、[projectManagement]、[errorReports] 等 | 以已綁定、`active`、公司 `active` 與有效 access 授權為前提                                                             |
| 下游 | LINE Messaging API                                       | 圖文選單的建立、更換，以及綁定、登入時連結或取消使用者的選單                                                           |
| 關聯 | [orgMaintenance]                                         | 清空 `company_id` 後由本模組承接重新綁定；停用／改角色／解除公司綁定時由其撤銷 refresh                                 |
| 關聯 | [bindingCredentials]                                     | `binding_key` 生命週期；第一階段 Key 建立後不變，第二階段輪替／撤銷時才清 `company_id` 並撤銷 refresh（見 [flows.md]） |
| 關聯 | [accessRecords]                                          | 登入成功／失敗寫入 `login_records`                                                                                     |
| 關聯 | [系統架構 — 身分驗證][architecture-auth]                 | 雙 Token 與 middleware 總覽                                                                                            |

## 關聯文件

- [flows.md]：登入、綁定、middleware、換票、登出與 refresh 撤銷交接。
- [data-rules.md]：登入、綁定與 Token 資料規則。
- [permissions.md]：登入與綁定允許／拒絕情境。
- [`users`][users-schema]：系統使用者資料表。
- [`refresh_tokens`][refresh-tokens-schema]：refresh 底帳。
- [`roles`][roles-schema]：角色資料表。
- [`companies`][companies-schema]：公司資料表。
- [bindingCredentials]：憑證自動產生與查看；第二階段輪替、撤銷、清 `company_id` 與撤銷 refresh。
- [orgMaintenance]：公司主檔、內部公司與帳號維運；清空 `company_id`；停用／改角色／解除公司綁定時撤銷 refresh。
- [accessRecords]：登入與請求稽核。
- [系統架構 — 身分驗證][architecture-auth]：身分驗證總覽。
- [projectManagement]：專案管理（下游）。
- [errorReports]：回報單（下游）。

[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[users-schema]: ../../schemas/users.md
[refresh-tokens-schema]: ../../schemas/refresh_tokens.md
[roles-schema]: ../../schemas/roles.md
[companies-schema]: ../../schemas/companies.md
[companies-internal]: ../../schemas/companies.md#內部公司辨識
[bindingCredentials]: ../bindingCredentials/overview.md
[orgMaintenance]: ../orgMaintenance/overview.md
[accessRecords]: ../accessRecords/overview.md
[architecture-auth]: ../../project/architecture.md#身分驗證
[projectManagement]: ../projectManagement/overview.md
[errorReports]: ../errorReports/overview.md
[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策
