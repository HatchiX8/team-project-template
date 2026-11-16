# orgMaintenance API Contract

> 公司與人員維護的第一版 API 契約入口，整理端點、有效決策、資料格式來源與未決上游依賴。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策寫入 Key 生成函式 `generateBindingKey()` 的位置與介面，同日工程師重新核准。前一版本：2026-11-05 依帶讀決策修訂；有效決策見下表；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍

第一版公司列表、建立、名稱更新、狀態更新，以及人員列表、編輯、解除公司綁定。公司列表直接由維護模組後端查詢資料庫取得 Key，不另呼叫憑證模組 API。

不新增人員建立、硬刪、直接換公司、角色主檔 CRUD、Key 手動核發／輪替／撤銷、單筆詳情或登入端點。本次沒有修改 Prisma、前端程式、Server 路由或 OpenAPI。

## 端點總覽

下列 Method／Path 已依 DEC-002-3、DEC-019 確認；列表 `type`／`keyword` 命名依 DEC-020，`type` 必填依 DEC-012。本修訂版已於 2026-11-05 經工程師逐組核准；待確認事項仍未定案。

| Method | Path | 用途 | 角色 | 契約 |
| --- | --- | --- | --- | --- |
| GET | `/api/companies` | 公司列表，包含 Key | manager、admin | [list-companies.md] |
| POST | `/api/companies` | 建立待啟用的客戶公司，回應不帶 Key | manager、admin | [create-company.md] |
| PATCH | `/api/companies/:companyId` | 修改公司名稱／顯示名稱 | manager、admin | [update-company.md] |
| PATCH | `/api/companies/:companyId/status` | 啟用、停用、再啟用公司 | manager、admin | [update-company-status.md] |
| GET | `/api/users` | 以 `type=customer` 或 `type=staff` 查詢人員 | admin | [list-users.md] |
| PATCH | `/api/users/:userId` | 同筆更新人員姓名、角色、狀態 | admin | [update-user.md] |
| POST | `/api/users/:userId/unbind-company` | 獨立解除公司綁定操作 | admin | [unbind-user-company.md] |

共通認證、DTO、錯誤碼與傳輸細節見 [common.md]。表中允許角色仍須通過 lineAuth 的最新 DB 授權檢查，不能只靠 JWT 舊角色。

## 已確認決策

本表記錄工程師本次對話的有效答案；最新修訂取代同題較早的候選方案。本修訂版已於 2026-11-05 經工程師逐組核准；DEC-010 於 2026-11-06 更新，同日工程師核准。

| 題號 | 有效決策 | 契約落點 |
| --- | --- | --- |
| DEC-001 | 人員表單一次更新全部成功或全部回滾；失敗保留輸入 | update-user |
| DEC-002-1 | 客戶／內部人員共用查詢 API，以類型參數區分 | list-users |
| DEC-002-2 | 解除公司綁定使用獨立 API | unbind-user-company |
| DEC-002-3 | 公司狀態共用 PATCH `/api/companies/:companyId/status`；目標為 active 或 disabled | update-company-status |
| DEC-003 | 公司列表由維護後端直接讀公司 Key，不呼叫憑證模組；建立時的生成函式分工見 DEC-010 | list-companies |
| DEC-004-1（修訂） | manager、admin 都可取得、查看及複製 Key；不擴增人員維護或第二階段 Key 操作權限 | list-companies、模組 permissions |
| DEC-004-2 | 列表提供編輯欄位，直接帶入表單，不另設詳情 API | list-companies、list-users |
| DEC-005-1 | 更新只傳異動欄位，省略者保留原值 | update-company、update-user |
| DEC-005-2 | query／body 出現未知欄位時整筆拒絕，400／INVALID_REQUEST | common、各端點 |
| DEC-006 | trim 後以整串關鍵字做不區分英文大小寫的部分比對；各指定欄位 OR，不拆詞、不跨欄位拼接 | 兩種列表 |
| DEC-007 | 基本資格通過後依最後可用 admin、專案負責人、專案成員、未結回報單目前承接者的順序回報第一個錯誤 | update-user、unbind-user-company |
| DEC-008-1 | 重複啟用／停用回 200、不再異動稽核或觸發副作用；重複解除已未綁定人員仍拒絕 | 狀態更新、人員更新、解除綁定 |
| DEC-008-2 | 同欄位以最後成功寫入者為準，不新增版本比對參數；交易內仍檢查業務限制 | 所有更新 |
| DEC-009 | 建立公司時名稱與代碼皆重複，先回名稱衝突 | create-company、common |
| DEC-010 | 建立公司由後端呼叫 `generateBindingKey()`，規則由 bindingCredentials 定義，程式放在 `shared`（見 [後端架構][key-function-dependency]）；列表仍直接讀 DB | create-company、憑證模組、後端架構 |
| DEC-011 | 公司實際停用的拒絕順序為內部公司保護 → 啟用中專案 → 未結回報單 | update-company-status、common |
| DEC-012 | 人員列表 type 必填，只接受 customer、staff；缺漏回 400／INVALID_REQUEST，不套預設 | list-users |
| DEC-013 | 公司名稱與人員 PATCH 的空物件拒絕，回 400／INVALID_REQUEST；不套用解除綁定 | update-company、update-user、common |
| DEC-014 | 解除公司綁定撤銷該人所有有效 refresh，與清空公司全部成功或全部回滾；撤銷失敗回 500 | unbind-user-company、common、維護與 lineAuth 文件 |
| DEC-015 | 公司名稱、公司狀態、人員更新與解除綁定成功回 200、data: null；建立仍回 201 與公司摘要 | 四支異動、common |
| DEC-016 | 公司名稱、公司顯示名稱、人員姓名 trim 後按 Unicode 碼點計數，上限仍為 100／20／100 | common、維護資料規則 |
| DEC-017 | 公司名稱／人員 PATCH 有合法欄位但正規化後全部同值，回 200、data: null，不更新稽核或觸發副作用；仍須通過適用驗證 | update-company、update-user |
| DEC-018 | 解除綁定 body 可省略或為空物件；null、陣列及任何業務欄位仍拒絕 | unbind-user-company |
| DEC-019 | 採用除已定案公司狀態外的六支端點 Method／Path，見上表 | 六支端點 |
| DEC-020 | 公司列表採 keyword；人員列表採 type、keyword；page／pageSize 沿用共用規範 | 兩種列表 |
| DEC-021 | 採用 common 的 DTO 欄位、型別、必有／nullable 與 customer／staff 差異；isInternal 由後端計算、不存 DB | common、列表、create-company |
| DEC-022 | 採用 common 的 HTTP、業務錯誤碼、訊息與各端點觸發條件，套用 DEC-009／011／014；上游帳號不可登錯誤除外 | common、各端點 |

再次確認：內部公司全系統只有一間；`isInternal` 由後端比對集中設定的固定 UUID 產生，不新增或儲存 DB 欄位。

建立公司回應仍不帶 Key。舊的「僅 admin 可取得 Key」及「manager 不顯示 Key」規則已被 DEC-004-1 修訂；其他角色與資料範圍沒有擴增。

## 來源與實作現況

| 來源 | 本次用途與狀態 |
| --- | --- |
| [維護模組]及其 flows／data-rules／permissions | 原 2026-11-04 已核准版本為基準；本次修訂依有效決策同步，修訂版於 2026-11-05 核准 |
| [共用規範] | 已核准；回應外層、HTTP、驗證、日期與分頁直接沿用 |
| [公司]、[人員]、[角色]、[refresh]、[登入紀錄] | 已核准 schema；另核對 projects、project_members、project_reports 的參照與狀態欄位 |
| [資料庫規範] | 已核准；DB snake_case、應用層 camelCase、稽核與時區語意 |
| [lineAuth 資料規則]與[流程] | 原版本已核准；本次依 DEC-014 修訂解除綁定 refresh 撤銷，修訂版於 2026-11-05 核准；授權查 DB 與名稱 JWT 語意維持 |
| [憑證模組]及其 flows／data-rules／permissions | overview／flows／data-rules 修訂版於 2026-11-05 核准；permissions 依 DEC-003、DEC-004-1 的修訂版於 2026-11-06 核准；同步 DEC-010 的 Key 生成函式與列表查詢分工；overview／flows／data-rules 於 2026-11-06 寫入函式位置與介面，同日工程師核准 |
| [維護 Block]、[表單]、[表格]與[語系] | 2026-11-04 文件記錄為靜態預覽，當時檢視三頁籤及新增／編輯表單；本次未重新檢視 UI 或驗證 API |
| [文件公版] | 文件狀態、相對連結與待確認事項的呈現方式 |

UI 的 `ident`／`key`／`createdAt` 只是示範資料命名，本契約依 DEC-021 採用 `code`／`bindingKey`／`createTime`；前端串接時須 mapping。角色中文名稱以維護頁對照為搜尋依據，不直接使用 roles schema 的參考中文列。

目前 UI 仍只讓 admin 顯示 Key；manager 的 Key 欄位與複製操作待 Developer 另行同步。示範搜尋目前先串接欄位再比對，串接時須改由後端依 DEC-006 的各欄位 OR 規則處理，不沿用跨欄位拼接。表單仍只做預覽，角色／狀態送出與 API 失敗恢復也未接線。後端仍須實作查詢、欄位投影、授權、交易與錯誤對應；現有全域錯誤處理不代表本契約的業務錯誤碼已可回傳。

## 待確認事項

### 上游依賴

**背景**

DEC-009～DEC-022 已確認本模組介面與修訂行為，但本節上游依賴仍待確認。內部公司識別的具體設定未定，目前 checkout 的 API 目錄沒有已合併的登入契約。

**待決定問題**

固定公司 UUID、集中設定／seed／存在性檢查須由對應文件確認。登入 middleware 對有效 access 但帳號不可登的精確錯誤碼，須與登入契約對齊，不在維護契約另定一套。

**決策結果**

待確認。公司建立不得用示範 Key 取代生成規則；列表／名稱更新契約可先核對，但相關實作仍依賴內部公司設定。JWT claim 名稱與登入端點不在本次範圍。

[key-function-dependency]: ../../../apps/server/docs/architecture.md#key-生成函式的依賴方式

[list-companies.md]: ./list-companies.md
[create-company.md]: ./create-company.md
[update-company.md]: ./update-company.md
[update-company-status.md]: ./update-company-status.md
[list-users.md]: ./list-users.md
[update-user.md]: ./update-user.md
[unbind-user-company.md]: ./unbind-user-company.md
[common.md]: ./common.md
[維護模組]: ../../modules/orgMaintenance/overview.md
[共用規範]: ../../project/conventions.md
[公司]: ../../schemas/companies.md
[人員]: ../../schemas/users.md
[角色]: ../../schemas/roles.md
[refresh]: ../../schemas/refresh_tokens.md
[登入紀錄]: ../../schemas/login_records.md
[資料庫規範]: ../../../apps/server/docs/database.md
[lineAuth 資料規則]: ../../modules/lineAuth/data-rules.md
[流程]: ../../modules/lineAuth/flows.md
[憑證模組]: ../../modules/bindingCredentials/overview.md
[維護 Block]: ../../../apps/web/src/app/maintenance/_block/maintenancePanel/index.tsx
[表單]: ../../../apps/web/src/app/maintenance/_block/maintenancePanel/comps/maintenance-dialog.tsx
[表格]: ../../../apps/web/src/app/maintenance/_block/maintenancePanel/comps/maintenance-table.tsx
[語系]: ../../../apps/web/src/config/locales/zh-TW.json
[文件公版]: ../../templates/documentation-standard.md
