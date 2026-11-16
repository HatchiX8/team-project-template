# orgMaintenance（維護模組）

> 說明公司與人員維護模組的目的、責任與邊界。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策寫入 Key 生成函式 `generateBindingKey()` 的位置與介面，同日工程師重新核准。前一版本：2026-11-05 原 2026-11-04 公司顯示名稱版本已核准；本次依帶讀 DEC-009～DEC-022 修訂 Key 生成分工、驗證及解除綁定 refresh 撤銷；決策索引見 [API 決策][api-decisions]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍

- 適用：公司、人員主檔維運，以及公司列表直接讀取 `binding_key` 供 manager、admin 查看／複製；建立公司由後端呼叫 `generateBindingKey()`（規則與函式位置見 [bindingCredentials]），並與公司資料一併寫入。
- 不適用：LINE 綁定驗證與首次啟用（見 [lineAuth]）；`binding_key` 產生規則與第二階段輪替／撤銷（見 [bindingCredentials]）；專案負責人挑選可指派人員的查詢（由 [projectManagement] 提供）。

## 目的

維護公司與人員主資料，供綁定、專案與其他業務模組引用。

## 責任

- 公司主檔建立與更新：建立時一律為 `pending`（待啟用），由專案負責人或系統管理員手動啟用為 `active` 後才能綁定與建立專案；`code` 建立後不可修改，名稱更新可改 `name`、`display_name`；停用／再啟用另有前提（見 [data-rules.md]）。第一版不硬刪。
- 內部公司由種子資料預建、全系統只有一間；本模組 API 只建立客戶公司，不接受或修改內部公司標記（見 [data-rules.md]）。
- 人員維運：改 `name`、清空 `company_id`、改 `role_id`、停用／再啟用（不含綁定時首次啟用；禁止改寫 `line_user_id`，見 [data-rules.md]、[flows.md]）。人員不能直接改到另一間公司，只能清空 `company_id` 並由本人重新綁定。
- 停用（`active`→`disabled`）、變更 `role_id` 或解除公司綁定時，須在**同一業務操作內**撤銷該使用者所有有效 refresh（於**本模組** repository 跨表更新 [`refresh_tokens`][refresh-tokens-schema]；**不**呼叫 [lineAuth] 程式碼）；與人員寫入**同成同敗**。受保護 API 另依 lineAuth middleware **查 DB** 使停用／新角色立即生效（見 [flows.md]、[lineAuth 流程][lineAuth-flows]）。
- `users.status` 只接受 `'active'` 或 `'disabled'`。
- 維運變更依基礎四欄稽核；不寫入 [accessRecords]，亦不另建維運稽核表。

## 邊界與不負責事項

- 不負責：綁定驗證與首次寫入 `users.status = 'active'`、簽發 access／refresh JWT、重新綁定時依公司類型重設角色（見 [lineAuth]）；憑證產生規則與第二階段輪替／撤銷（[bindingCredentials]；第一階段 Key 建立後不變，見 [data-rules.md]）；`roles` 主檔 CRUD（第一版僅參照）；專案與回報業務、可指派人員查詢、統計報表；登入／API 超限稽核（[accessRecords]）。

## 主要角色

| 角色 | 系統角色 | 與本模組的關係 |
| --- | --- | --- |
| 系統管理員 | `admin` | 可使用全部功能：公司維護與人員維護 |
| 專案負責人 | `manager` | 可查看、建立、編輯 `name`、`display_name`、停用／再啟用全部公司，也可查看／複製 Key 交付客戶；不能維護人員 |
| 一般人員 | `handler` | 不能使用本模組 |
| 分析人員 | `analyst` | 不能使用本模組 |
| 客戶 | `user` | 不能使用本模組 |

本模組文件中的「一般人員」指系統角色 `handler`，即非系統管理員的內部員工，不含客戶。細部矩陣見 [permissions.md]。第一版不設「公司管理員」。

## 維護畫面與本輪同步範圍

2026-11-03 工程師已逐項確認公司代碼、名稱與人員姓名規則、待啟用公司操作、角色可見範圍、本人操作與可用 admin 保護、解除公司綁定及未綁定人員歸類、最近成功登入、搜尋分頁與操作回饋。詳細規則分別集中於 [data-rules.md]、[permissions.md]、[flows.md]，此處不重列。

Web 維持三個頁籤：公司、客戶端人員、內部人員。Page 放標題與小語，單一 Block 統整頁籤、查詢、列表、分頁及頁面操作；Table 與純文字確認窗使用共用元件，表單留在 Block。Block 可協調多個未來 API，不代表所有操作共用一個 Endpoint。

公司金鑰的格式與產生方式由 [bindingCredentials] 定義；本模組不另定長度、字元集或生成演算法。2026-11-04 工程師修訂查看權限：manager、admin 均可取得 Key，以便與客戶溝通並交付綁定；維護後端直接查公司資料庫列，不呼叫憑證模組 API。具體可見範圍見 [permissions.md]。

2026-11-03 的同步範圍為文件與示範資料切版，未串接 API，也未建立 API Contract。2026-11-04 公司顯示名稱任務已核准 9 份文件修訂並授權同步 Prisma 與維護頁，當時跳過 API Contract；此為歷史範圍。

2026-11-04 依工程師逐題確認結果建立 [API Contract]；2026-11-05 再依帶讀 DEC-009～DEC-022 修訂契約與直接關聯文件；本修訂版已經工程師核准，未改寫前端或 Server。維護頁仍為示範資料預覽，目前 manager 的 Key 欄位與複製權限尚待 Developer 同步；後端授權、交易、查詢與交接檢查不因文件完成就視為已實作。登入 JWT 名稱需求仍由 lineAuth 承接，本次未修改 JWT claim 或登入端點；lineAuth 文件僅同步解除綁定的 refresh 撤銷行為。

公司顯示名稱適用客戶公司與內部公司；維護表格在公司名稱右側呈現，新建／編輯表單同步提供欄位。詳細輸入與版面規格集中於 [data-rules.md]；登入模組負責將公司顯示名稱與人員原始姓名放入 access JWT，前端自行決定使用位置，見 [lineAuth]。

## 上下游

| 方向 | 模組／系統 | 說明 |
| --- | --- | --- |
| 下游 | [lineAuth] | 引用公司主檔；人員建立、首次啟用與重新綁定在該模組；本模組停用／改角色／解除公司綁定時自行撤銷 refresh |
| 下游 | [projectManagement]、[errorReports] | 引用公司／人員；停用公司、改角色、停用與清空公司的前提見 [data-rules.md] |
| 下游 | [bindingCredentials] | Key 掛於公司列；建立公司時依其規則自動產生 |

## 關聯文件

- [flows.md]：流程與狀態轉換。
- [data-rules.md]：資料規則與欄位維運歸屬。
- [permissions.md]：權限。
- [`companies` schema][companies-schema]：公司資料表。
- [`users` schema][users-schema]：使用者資料表。
- [lineAuth]：綁定與首次啟用；登入／middleware 行為。
- [lineAuth 流程][lineAuth-flows]：登入／綁定與 refresh 撤銷交接。
- [`refresh_tokens` schema][refresh-tokens-schema]：refresh 底帳（本模組跨表撤銷寫入）。
- [bindingCredentials]：憑證生命週期。
- [projectManagement]：專案、負責人與可指派人員查詢。
- [errorReports]：回報單（引用人員／公司）。
- [accessRecords]：登入／API 稽核（與本模組維運無關）。

[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[companies-schema]: ../../schemas/companies.md
[users-schema]: ../../schemas/users.md
[refresh-tokens-schema]: ../../schemas/refresh_tokens.md
[lineAuth]: ../lineAuth/overview.md
[lineAuth-flows]: ../lineAuth/flows.md
[bindingCredentials]: ../bindingCredentials/overview.md
[projectManagement]: ../projectManagement/overview.md
[errorReports]: ../errorReports/overview.md
[accessRecords]: ../accessRecords/overview.md

[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策

[API Contract]: ../../api-contracts/orgMaintenance/README.md
