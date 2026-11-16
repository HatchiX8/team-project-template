# orgMaintenance — 流程

> 公司與人員維護流程，以及狀態轉換。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策寫入 Key 生成函式 `generateBindingKey()` 的位置與介面，同日工程師重新核准。前一版本：2026-11-05 原 2026-11-04 公司顯示名稱版本已核准；本次依帶讀 DEC-009～DEC-022 修訂 Key 生成分工、驗證及解除綁定 refresh 撤銷；決策索引見 [API 決策][api-decisions]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍

orgMaintenance 的主檔維護與公司列表 Key 查看；不含 LINE 綁定驗證與重新綁定（見 [lineAuth]），亦不另定 `binding_key` 產生規則（見 [bindingCredentials]）。
操作授權見 [permissions.md]；資料規則、名詞（未結回報單、可用 admin、內部公司）與前提條件見 [data-rules.md]。

## 正常流程（草案）

### 公司維護（專案負責人或系統管理員）

1. 建立公司：輸入 `name`、`display_name`、人工指定的 `code`，依 [data-rules.md] 正規化與驗證；一律建立為 `pending` 的客戶公司，並一併寫入由後端呼叫 `generateBindingKey()` 取得的 `binding_key`（規則與函式位置見 [bindingCredentials]）；公司與 Key 必須全部成功或全部回滾。建立回應不帶 `binding_key`。
2. 啟用公司：把 `pending` 改為 `active`；之後才能綁定與新建專案。
3. 更新公司：可改 `name`、`display_name`；待啟用或停用中的公司也可以改。內部公司的顯示名稱沿用相同維護規則；人員原始姓名不加前綴、不因公司顯示名稱異動而逐筆改寫。
4. 停用公司：確認底下所有專案都已停用、沒有未結回報單，且不是內部公司後，從 `active` 或 `pending` 改為 `disabled`；不清既有關聯資料。
5. 再啟用公司：從 `disabled` 改回 `active`，保留原有 `binding_key`。

公司為 `pending` 時比照停用：[lineAuth] 拒絕該公司綁定，[projectManagement] 拒絕為該公司新建或啟用專案；manager、admin 仍可查看 `binding_key`。維護公司列表後端直接讀公司資料庫列，不呼叫憑證 API，查看／複製供交付客戶綁定，不改 Key。

### 人員維護（系統管理員）

6. 改 `name`，或執行「解除公司綁定」把 `company_id` 清成 `NULL`，保留 LINE 身分及帳號，要求本人重新綁定（重新綁定與角色重設見 [lineAuth]）。
7. 改角色：新角色須與所屬公司類型一致，並通過 [data-rules.md] 的拒絕條件檢查。
8. 停用人員（`active`→`disabled`）：通過拒絕條件檢查後寫入。
9. 再啟用人員（`disabled`→`active`）：所屬公司停用中也可以再啟用。

### 撤銷 refresh

- 若本次寫入為**停用**、**變更 `role_id`**或**解除公司綁定**：須在同一業務操作內，於**本模組** repository 撤銷該使用者所有有效 refresh（跨表更新 `refresh_tokens`；不呼叫 [lineAuth]）；與人員寫入同成同敗（見 [lineAuth 流程 — 停用、角色變更與解除公司綁定時撤銷 refresh][lineAuth-flows-revoke]）。業務 API 授權另依 lineAuth middleware 查 DB 立即套用停用／新角色／未綁定狀態。
- 再啟用或改 `name` 不撤銷 refresh。

### 取消圖文選單連結

- 清空 `company_id` 或停用人員的資料庫寫入完成後，取消該使用者的個別圖文選單連結，恢復帳號綁定選單（見 [lineAuth 流程 — 圖文選單切換][lineAuth-flows-richmenu]）。
- 呼叫失敗時記錄 Log，操作結果不受影響、不回滾；使用者下次登入時，[lineAuth] 會再取消一次。
- 再啟用人員時不立即連結；使用者下次登入時，由 [lineAuth] 依公司類型連結選單。改 `name`、改角色不改變選單。
- 停用公司時不取消該公司使用者的圖文選單連結（見 [lineAuth 流程 — 圖文選單切換][lineAuth-flows-richmenu]）。使用者仍保留原客戶選單，點選後由頁面與 API 拒絕。

其他模組引用最新主檔。

## 例外流程（草案）

授權拒絕見 [permissions.md]；下表 #1–#23 依 2026-10-20 核對的 23 條流程整理，編號對應核對順序；#24–#26 為 2026-10-21 新增的 `pending` 公司情境。

| # | 情境 | 預期處理 |
| --- | --- | --- |
| 1 | 建立公司時帶 `status` 或內部公司標記 | 不接受；一律建立為 `pending` 的客戶公司，並自動產生 `binding_key`（回應不帶 Key） |
| 2 | 更新公司 `code` | 拒絕；名稱更新可改 `name`、`display_name`（待啟用或停用中的公司也可以改） |
| 3 | 停用公司（`active` 或 `pending`） | 前提都符合時允許；不清既有關聯（見 [data-rules.md]）；之後新綁定由 [lineAuth] 拒絕；`binding_key` 保留，manager、admin 仍可查看 |
| 4 | 再啟用公司 | 允許；沿用原有 `binding_key`，不重新產生或清空 |
| 5 | 調整人員 `name`、把 `company_id` 清成 `NULL` | 允許改 `name`；清空公司須通過拒絕條件；公司的 `binding_key` 不動 |
| 6 | 改人員角色 | 新角色須與公司類型一致；`company_id` 為 `NULL` 時拒絕；停用中的人員可以改 |
| 7 | 停用人員 | 通過拒絕條件時允許；客戶有未結回報單仍可停用 |
| 8 | 再啟用人員 | 允許；所屬公司停用中也可以 |
| 9 | 停用仍是專案負責人的人（含停用的專案） | 拒絕；須先於 [projectManagement] 改派 |
| 10 | 停用公司時底下仍有啟用中的專案 | 拒絕 |
| 11 | 停用公司時有未結回報單 | 拒絕 |
| 12 | 停用內部公司，或透過 API 指定／修改內部公司標記 | 拒絕 |
| 13 | 把專案負責人改成非 `manager` | 拒絕 |
| 14 | 清空仍是專案負責人、專案成員或未結回報單目前承接者的 `company_id` | 拒絕 |
| 15 | 把人員直接改到另一間公司 | 拒絕；只能清空 `company_id` 後由本人重新綁定 |
| 16 | 新角色與公司類型不符（客戶公司非 `user`；內部公司為 `user`） | 拒絕 |
| 17 | 把專案成員或未結回報單目前承接者改成 `manager` 或 `analyst` | 拒絕 |
| 18 | 改角色、停用或清空公司後，系統裡不剩任何可用 admin | 拒絕 |
| 19 | 停用仍是專案成員或未結回報單目前承接者的人 | 拒絕 |
| 20 | 嘗試硬刪公司或人員 | 拒絕（第一版不提供） |
| 21 | 本模組嘗試改寫 `line_user_id` | 拒絕 |
| 22 | `status` 傳入 `active`、`disabled` 以外的值 | 拒絕；`status` 只接受 `active` 或 `disabled`（`pending` 只在建立公司時由系統寫入，不能透過更新設定） |
| 23 | 無權限的角色呼叫本模組 | 拒絕（見 [permissions.md]） |
| 24 | 啟用 `pending` 公司 | 允許；專案負責人或系統管理員改為 `active` |
| 25 | `pending` 公司綁定，或為其新建／啟用專案 | 拒絕；比照停用（綁定由 [lineAuth] 拒絕，專案由 [projectManagement] 拒絕） |
| 26 | 把 `active` 或 `disabled` 公司改回 `pending` | 拒絕 |

## 狀態變化

### 使用者（`users.status`）

取值見 [`users` schema][users-schema]（本檔不重列型別／預設）：`active`（啟用）、`disabled`（停用）。

#### 已確認的轉換（第一版）

| 從 | 到 | 條件／操作者 |
| --- | --- | --- |
| （新建） | `active` | 僅 [lineAuth] 首次綁定建立使用者時寫入；不經本模組 |
| `active` | `disabled` | 本模組系統管理員停用；須通過 [data-rules.md] 的拒絕條件；與撤銷 refresh 同成同敗（本模組跨表寫入） |
| `disabled` | `active` | 本模組系統管理員再啟用；所屬公司停用中也可以（不撤銷 refresh） |

本模組禁止其他轉換。

### 公司（`companies.status`）

取值見 [`companies` schema][companies-schema]：`pending`（待啟用；比照 `disabled`）、`active`（可供綁定、業務登入與新建專案）、`disabled`（[lineAuth] 拒絕該公司新綁定與該公司使用者業務登入；[projectManagement] 拒絕新建／啟用專案）。manager、admin 在任何狀態都可由維護列表查看 `binding_key`。

#### 已確認的轉換（第一版）

| 從 | 到 | 條件／操作者 |
| --- | --- | --- |
| （新建） | `pending` | 本模組專案負責人或系統管理員建立；一律 `pending` |
| `pending` | `active` | 本模組專案負責人或系統管理員手動啟用 |
| `pending` | `disabled` | 本模組專案負責人或系統管理員；停用前提同下列 `active`→`disabled`（待啟用公司沒有專案與回報單，通常自然符合） |
| `active` | `disabled` | 本模組專案負責人或系統管理員；底下專案全停用、無未結回報單、不是內部公司；不清既有關聯資料（見 [data-rules.md]） |
| `disabled` | `active` | 本模組專案負責人或系統管理員；保留原有 `binding_key` |

不能從 `active` 或 `disabled` 改回 `pending`。內部公司由種子資料建立，不經 `pending`。

第一版不提供刪除公司。

## Web 操作與回饋

### API 對齊後的更新流程

- 人員表單一次修改姓名、角色及狀態時，全部成功或全部回滾；角色或停用被拒絕，姓名也不寫入。一般更新僅寫入傳入欄位，不把省略值清空。
- 客戶／內部人員共用查詢 API；解除公司綁定獨立操作。公司狀態使用 `PATCH /api/companies/:companyId/status`，目標只接受 active、disabled；名稱更新不混入狀態更新。
- 基本資格驗證後，人員適用的業務拒絕順序固定為最後可用 admin、專案負責人、專案成員、未結回報單目前承接者，僅回第一個命中的具體原因；各條件是否阻擋仍依 [data-rules.md] 的操作矩陣。
- 公司／人員啟停目標與當下狀態相同時，合法重送回 200，不再次寫稽核、撤銷 refresh 或呼叫 LINE；這是無異動成功，不新增狀態轉換。人員同次請求另有實際欄位變更時，仍處理其餘異動。
- 已未綁定者再次解除公司綁定仍拒絕。同欄位並行更新以最後成功寫入值為準，不增加版本參數；交易中的最後 admin 與交接保護不變。

### 畫面與回饋

- 公司 `pending` 列提供編輯公司名稱／公司顯示名稱、啟用、停用；停用後可再啟用為 `active`，不能回到 `pending`。公司停用前提不因待啟用而省略。
- 公司表格與新增／編輯表單的顯示名稱欄位順序、驗證及窄螢幕呈現依 [data-rules.md]「公司顯示名稱與維護畫面」。
- 人員解除公司綁定後不移除帳號，依保留角色留在原頁籤；未綁定的欄位與操作規則見 [data-rules.md]。
- 頁籤、搜尋及分頁依 [data-rules.md] 查詢規則；未來由 Block 發起查詢並更新表格，Table 僅負責渲染。
- 後端負責最終驗證並回傳可判斷原因的錯誤代碼；前端依代碼取得語系訊息。具體代碼、Endpoint 及 DTO 見 [API Contract]，已依 DEC-019／021／022 逐題確認，本修訂版已經工程師核准，未驗證實作。
- 寫入失敗時保留表單值，不顯示成功或清空輸入；純文字確認失敗時保留列表資料並提示原因。
- 寫入成功後重新取得目前列表；重取失敗須分開提示「操作成功，但列表更新失敗」，不能誤報為寫入失敗或因此再次送出寫入。
- 純文字操作使用共用確認窗；新增／編輯表單留在頁面 Block。切版階段僅驗證輸入並顯示預覽提示，不模擬後端成功、refresh 撤銷或資料異動。
- 列表提供編輯需要的欄位直接預填，不另查單筆詳情；送出時仍依最新 DB 驗證。本人降權／停用／解除綁定成功後，可能已無權重取列表，不能因此把已完成異動報成失敗或再次送出。

## 跨模組互動

- [lineAuth]：綁定、重新綁定與首次啟用；重新綁定時依公司類型重設角色。本模組承接其後停用／再啟用與主檔調整；停用、變更 `role_id` 或解除公司綁定時由本模組自行撤銷 refresh；清空 `company_id`、停用人員後，由本模組取消圖文選單連結；停用公司不取消。
- 公司顯示名稱修改後，[lineAuth] 於下一次登入、綁定成功或換票簽發 access JWT 時讀取最新名稱；舊 token 不會被改寫，前端取得新 token 後才反映更新。
- [projectManagement]：改角色、停用、清空公司前確認專案負責人與成員身分；停用公司前確認專案都已停用。專案負責人挑選人員的查詢由該模組提供。
- [errorReports]：停用公司前確認沒有未結回報單；改角色、停用、清空公司前確認不是未結回報單的目前承接者。
- [bindingCredentials]：建立公司時依其規則自動產生 `binding_key`；第一階段 Key 建立後不變，沒有輪替或撤銷，因此不影響已綁定的帳號（輪替、撤銷與清空延到第二階段）。

## 關聯文件

- [overview.md]：模組概覽。
- [data-rules.md]：資料規則與前提條件。
- [permissions.md]：權限。
- [`companies` schema][companies-schema]：公司資料表。
- [`users` schema][users-schema]：使用者資料表。
- [lineAuth]：綁定與首次啟用；登入／middleware。
- [lineAuth 流程][lineAuth-flows]：綁定／登入流程。
- [lineAuth 流程 — 停用、角色變更與解除公司綁定時撤銷 refresh][lineAuth-flows-revoke]：撤銷 refresh 交接。
- [bindingCredentials]：憑證生命週期。
- [bindingCredentials 流程][bindingCredentials-flows]：Key 自動產生、查看與第二階段操作。
- [projectManagement]：專案管理。
- [errorReports]：回報單。

[overview.md]: ./overview.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[companies-schema]: ../../schemas/companies.md
[users-schema]: ../../schemas/users.md
[lineAuth]: ../lineAuth/overview.md
[lineAuth-flows]: ../lineAuth/flows.md
[lineAuth-flows-revoke]: ../lineAuth/flows.md#停用角色變更與解除公司綁定時撤銷-refresh
[lineAuth-flows-richmenu]: ../lineAuth/flows.md#圖文選單切換
[bindingCredentials]: ../bindingCredentials/overview.md
[bindingCredentials-flows]: ../bindingCredentials/flows.md
[projectManagement]: ../projectManagement/overview.md
[errorReports]: ../errorReports/overview.md

[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策

[API Contract]: ../../api-contracts/orgMaintenance/README.md
