# orgMaintenance — 權限

> 公司與人員主檔維護的權限與拒絕情境。下方矩陣依工程師 2026-10-20 確認的決策整理。
>
> **文件狀態：已核准。** 2026-11-05 原 2026-11-04 公司顯示名稱版本已核准；本次依帶讀 DEC-009～DEC-022 修訂 Key 生成分工、驗證及解除綁定 refresh 撤銷；決策索引見 [API 決策][api-decisions]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍

誰可建立／編輯／查看公司與人員主檔，以及停用／再啟用等維運狀態變更。  
`binding_key` 第一版由維護公司列表直接讀 DB 並提供查看／複製；第二階段核發、輪替、撤銷仍見 [bindingCredentials]，本次不擴增這些權限。建立公司時自動產生的 Key 不在建立回應中顯示。

- 系統角色對應：客戶＝`user`、一般人員＝`handler`、專案負責人＝`manager`、分析人員＝`analyst`、系統管理員＝`admin`。本模組的「一般人員」指非系統管理員的內部員工，不含客戶。
- 第一版不設「公司管理員」。
- 公司「啟用」指 `pending`→`active`；「再啟用」指 `disabled`→`active`。人員綁定成功時的首次啟用屬 [lineAuth]，非本模組操作。
- 專案負責人挑選可指派人員的查詢由 [projectManagement] 提供，不在本模組。

## 角色權限

| 操作 | 客戶（`user`） | 一般人員（`handler`） | 專案負責人（`manager`） | 分析人員（`analyst`） | 系統管理員（`admin`） |
| --- | --- | --- | --- | --- | --- |
| 查看公司資料 | 否 | 否 | 可（全部公司） | 否 | 可（全部公司） |
| 查看／複製公司 `binding_key` 明文 | 否 | 否 | 可（全部公司、不分狀態） | 否 | 可（全部公司、不分狀態） |
| 建立公司 | 否 | 否 | 可 | 否 | 可 |
| 編輯公司 `name`、`display_name` | 否 | 否 | 可（全部公司） | 否 | 可（全部公司） |
| 啟用／停用／再啟用公司 | 否 | 否 | 可（全部公司） | 否 | 可（全部公司） |
| 修改公司 `code` | 否 | 否 | 否 | 否 | 否 |
| 指定或修改內部公司標記 | 否 | 否 | 否 | 否 | 否 |
| 硬刪公司 | 否 | 否 | 否 | 否 | 否 |
| 查看人員資料 | 否 | 否 | 否 | 否 | 可（跨公司） |
| 維護人員（改 `name`、清空 `company_id`、改 `role_id`、停用／再啟用） | 否 | 否 | 否 | 否 | 可（跨公司） |
| 把人員直接改到另一間公司 | 否 | 否 | 否 | 否 | 否 |
| 改寫 `line_user_id` | 否 | 否 | 否 | 否 | 否 |
| 硬刪人員 | 否 | 否 | 否 | 否 | 否 |

說明：

- 停用公司的前提（底下專案全停用、沒有未結回報單、不是內部公司），系統管理員也要遵守（見 [data-rules.md]）。
- 改角色、停用、清空公司另須通過 [data-rules.md] 的拒絕條件。
- 停用、變更 `role_id` 或解除公司綁定時須由本模組撤銷 refresh，並與人員寫入同成同敗（見 [data-rules.md]、[flows.md]）。
- Key 查看角色與 [bindingCredentials 權限][bindingCredentials-permissions]同步；放寬查看不代表可以手動核發／輪替／撤銷。

## 資料可見範圍

- 客戶、一般人員、分析人員：不透過本模組查看任何公司／人員資料。
- 專案負責人：可查看全部公司資料；不透過本模組查看人員資料。
- 公司顯示名稱與公司名稱使用相同可見及編輯範圍，包含內部公司；人員名稱的組合顯示不新增人員維護權限。
- 系統管理員：可跨公司查看本模組維運所需之公司與人員資料。
- `binding_key` 明文可由 manager、admin 查看全部公司，不分 pending、active、disabled；查詢由維護後端直接讀資料庫，不呼叫憑證模組。

## Web 呈現與回應資料

- `admin` 可使用三個頁籤，維護全部公司與人員，也可查看／複製金鑰。
- `manager` 僅可使用公司維護，顯示金鑰欄位與複製操作；不顯示人員頁籤。其他角色不可使用本頁。
- 前端隱藏不取代後端授權；未授權的回應不得含金鑰或人員資料。公司列表對 manager、admin 皆可回傳 Key；建立公司不論操作者都不回傳 Key，之後由維護列表直接查 DB 取得，不另外串接憑證 API。
- 以上為修訂後畫面規格；目前 UI 仍將 Key 限於 admin，待 Developer 另行同步，不能以現有隱藏方式反推新權限。
- 不一律禁止本人操作；改角色、停用、解除公司綁定仍依 [data-rules.md] 檢查交接、保留至少一位可用 admin，並由後端以交易保護並行操作。
- 未綁定人員保留在原類型清單，可改姓名、停用／再啟用；不能改角色、直接指定公司或再次解除公司綁定。

## 操作限制與拒絕情境

授權與資料條件的拒絕如下，編號對應 [flows.md] 例外流程；名詞與條件細節見 [data-rules.md]。

| # | 情境 | 預期結果 |
| --- | --- | --- |
| 1 | 建立公司時帶 `status` 或內部公司標記 | 不接受；一律建立為 `pending` 的客戶公司 |
| 2 | 更新公司 `code` | 拒絕 |
| 5 | 專案負責人呼叫人員維護（含查看人員） | 拒絕 |
| 6 | `company_id` 為 `NULL` 時改角色 | 拒絕 |
| 9 | 停用仍是專案負責人的人（含停用的專案） | 拒絕 |
| 10 | 停用公司時底下仍有啟用中的專案 | 拒絕（系統管理員也適用） |
| 11 | 停用公司時有未結回報單 | 拒絕（系統管理員也適用） |
| 12 | 停用內部公司，或透過 API 指定／修改內部公司標記 | 拒絕 |
| 13 | 把專案負責人改成非 `manager` | 拒絕 |
| 14 | 清空仍是專案負責人、專案成員或未結回報單目前承接者的 `company_id` | 拒絕 |
| 15 | 把人員直接改到另一間公司 | 拒絕 |
| 16 | 新角色與公司類型不符 | 拒絕 |
| 17 | 把專案成員或未結回報單目前承接者改成 `manager` 或 `analyst` | 拒絕 |
| 18 | 改角色、停用或清空公司後不剩任何可用 admin | 拒絕 |
| 19 | 停用仍是專案成員或未結回報單目前承接者的人 | 拒絕 |
| 20 | 嘗試硬刪公司或人員 | 拒絕 |
| 21 | 嘗試改寫 `line_user_id` | 拒絕 |
| 22 | `status` 傳入 `active`、`disabled` 以外的值 | 拒絕 |
| 23 | 客戶、一般人員、分析人員呼叫本模組任一 API | 拒絕 |
| 25 | `pending` 公司綁定，或為其新建／啟用專案 | 拒絕（由 [lineAuth]、[projectManagement] 拒絕） |
| 26 | 把 `active` 或 `disabled` 公司改回 `pending` | 拒絕 |
| — | 非 manager、admin 透過維護列表查看 Key 明文 | 本模組拒絕；第二階段核發／輪替／撤銷仍依 [bindingCredentials] |

以下情境允許，不列為拒絕：停用中的公司改 `name`、`display_name`（#2）、前提都符合時停用公司（#3）、再啟用公司（#4）、專案負責人或系統管理員啟用 `pending` 公司（#24）、停用有未結回報單的客戶（#7）、所屬公司停用中再啟用人員（#8）、停用中的人員改角色（#6）。

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：流程、例外與狀態轉換。
- [data-rules.md]：資料規則與拒絕條件。
- [lineAuth]：綁定與首次啟用；停用／改角色／解除公司綁定時由本模組自行撤銷 refresh。
- [bindingCredentials]：憑證模組。
- [bindingCredentials 權限][bindingCredentials-permissions]：Key 操作權限。
- [projectManagement]：專案負責人改派與可指派人員查詢。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[lineAuth]: ../lineAuth/overview.md
[bindingCredentials]: ../bindingCredentials/overview.md
[bindingCredentials-permissions]: ../bindingCredentials/permissions.md
[projectManagement]: ../projectManagement/overview.md

[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策
