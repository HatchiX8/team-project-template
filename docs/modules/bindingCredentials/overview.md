# bindingCredentials（憑證模組）

> 說明公司綁定憑證（`binding_key`）由誰管理、如何流轉，以及與 LINE 身分驗證（lineAuth）模組的分工。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策寫入 Key 生成函式 `generateBindingKey()` 的位置與介面，同日工程師重新核准。前一版本：2026-11-05 合併兩個已核准版本並清除衝突標記：保留 16 碼 Key 格式決策與 DEC-010，待確認事項縮小為 Key 生成函式的介面與依賴方式，同日工程師重新核准。合併來源一：2026-11-05 依 DEC-010 同步建立公司呼叫本模組 Key 生成函式；既有查看角色與第二階段範圍維持；決策索引見 [API 決策][api-decisions]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。 合併來源二：2026-11-05 依工程師決策將 `binding_key` 格式改為 16 碼、不含分隔符號，同日工程師重新核准。先前版本內容依工程師提供的模組劃分、2026-10-20 orgMaintenance 核對決策、2026-10-21 bindingCredentials 核對決策及 2026-11-04 `binding_key` 格式決策整理；2026-11-04 工程師核准。

## 用途

管理各公司的 `companies.binding_key`：產生、查看，以及欄位業務語意與管理端權限。客戶公司與內部公司共用同一套 `binding_key` 機制，不另設內部代碼。使用者輸入憑證完成綁定，由 [lineAuth] 負責。

第一階段（第一版）只做兩件事：

- **建立公司時自動產生**：每家公司建立時一併產生一組 `binding_key`，包含種子資料預建的內部公司。之後第一版不再改變這組 Key。
- **授權角色查看**：專案負責人與系統管理員可在維護頁查看／複製任一公司目前的 `binding_key` 明文，供交付客戶綁定；維護後端直接查 DB，不另呼叫本模組 API。

排程輪替（每 180 天）、手動核發、手動輪替、撤銷、查看中繼資料，以及輪替／撤銷時清空已綁定帳號的 `company_id`，都延到第二階段（見 [ADR-0003]）。資料庫以明文存放 `binding_key`（不加密、不雜湊）。

## 名詞說明

| 名詞 | 說明 |
| --- | --- |
| `binding_key` | 公司綁定憑證；存在 `companies` 單一欄位，非使用者密碼；DB 存明文 |
| 自動產生 | 建立公司（含內部公司種子資料）時，一併寫入一組新的非空 `binding_key` |
| 輪替（第二階段） | 以新憑證覆寫舊值；同一公司同一時間僅一把有效值。ADR 所稱「刷新」即輪替；覆寫後不保留舊值 |
| 排程輪替（第二階段） | 以 `node-cron` 每 180 天整批執行；步驟見 [flows.md — 第二階段][flows-phase2] |
| 撤銷（第二階段） | 將 `binding_key` 設為 `NULL` |
| 已綁定至該公司的使用者 | `users.company_id` 等於該公司的使用者；第一階段 Key 不變，不受影響；第二階段輪替／撤銷時由**本模組**將該欄位設為 `NULL`（見 [data-rules.md]、[`users` schema][users-schema]） |
| 第一階段／第二階段 | 第一階段即第一版範圍；第二階段為之後版本，本文件標示為第二階段的內容第一版不實作 |

## 適用範圍

本模組負責：

- `binding_key` 的產生規則與欄位業務規則（見 [data-rules.md]）。生成函式為 `apps/server/src/shared/binding-key.ts` 的 `generateBindingKey()`：規則由本模組定義，程式放在 `shared`（見 [後端架構][key-function-dependency]）。建立公司的操作本身屬 [orgMaintenance]，由其後端呼叫此函式，再與公司資料一併寫入，全部成功或全部回滾（DEC-010）。
- `binding_key` 查看政策（見 [permissions.md]）；第一版實際查詢與回應由維護模組公司列表直接讀 DB，不提供另一套憑證查看端點。
- 第二階段：排程輪替、手動核發、手動輪替、撤銷，以及輪替或撤銷時將受影響使用者的 `users.company_id` 設為 `NULL`，並在**同一業務操作內**撤銷該等使用者所有有效 refresh（於**本模組** repository 跨表更新 `refresh_tokens`；不呼叫 [lineAuth]；全部成功或全部回滾）。
- 與 [`companies` schema][companies-schema] 一致；不另建獨立憑證表，亦不保留歷史憑證。

本模組不負責：

- 綁定驗證、拒絕與重新綁定（使用者再次輸入憑證寫回 `company_id`，並依公司類型重設角色）→ [lineAuth]。
- 第一階段把 `users.company_id` 清成 `NULL`（系統管理員在 [orgMaintenance] 清空，要求本人重新綁定）。
- 公司主檔維護（建立公司、`companies.status` 的維運變更與內部公司標記）→ [orgMaintenance]。
- 簽發 access／refresh JWT、換票與 middleware → [lineAuth]。
- 報表、專案業務。
- 第二階段儲存與存取強化 → [infoSecurity]。

## 建議閱讀順序

| 順序 | 文件 | 適合回答 |
| --- | --- | --- |
| 1 | 本檔 | 模組做什麼、第一／第二階段範圍 |
| 2 | [permissions.md] | 誰能查看 Key |
| 3 | [flows.md] | 自動產生、查看與第二階段操作步驟 |
| 4 | [data-rules.md] | 儲存、唯一性、狀態語意 |
| 5 | [ADR-0003] | 第二階段 180 天刷新，以及輪替對已綁定帳號的影響 |

## 主要角色

專案負責人、系統管理員均可查看／複製 `binding_key`，權限見 [permissions.md]。第一階段沒有其他手動操作，第二階段手動核發／輪替／撤銷仍限系統管理員，不因本次查看權限修訂擴增。

[lineAuth] 驗證輸入並承接重新綁定；不擁有憑證生命週期，亦不執行第二階段輪替／撤銷時的 `company_id` 清空或 refresh 撤銷寫入。

## 上下游關係

| 方向 | 模組 | 關係 |
| --- | --- | --- |
| 上游 | [orgMaintenance] | 公司主檔（含 `status` 與內部公司標記）；建立公司時一併寫入依本模組規則產生的 `binding_key`；第一階段由其清空 `company_id` 觸發重新綁定 |
| 關聯 | [lineAuth] | 明文比對目前 `binding_key`；承接重新綁定（第二階段含本模組清 `company_id` 並撤銷 refresh 之後） |
| 關聯 | [infoSecurity] | 後續可能加強儲存與存取控制 |

本模組不保留歷史 `binding_key`，故不依賴 [dataCleanup] 清理憑證歷史。

## 專案約定摘要

下列已定案內容的細節以 [data-rules.md]、[flows.md]、[permissions.md] 與 [ADR-0003] 為準：

- 儲存：DB 明文；綁定時輸入必須與欄位值完全相同，區分大小寫。
- 格式：16 碼隨機大小寫英文與數字，不含 `-`；細節見 [`binding_key` 格式與產生方式][binding-key-format]。
- 產生：建立公司（含內部公司種子資料）時自動產生；建立公司的回應不帶 Key。
- 查看：專案負責人、系統管理員可在維護頁查看／複製明文，不分公司狀態；由維護後端直接讀 DB，不另串接憑證 API。
- 公司停用再啟用：沿用原本的 Key，不重新產生。
- 第一階段 Key 建立後不變，因此不影響已綁定的帳號。
- 第二階段：排程每 180 天整批輪替、手動核發、手動輪替、撤銷、查看中繼資料；輪替或撤銷時清對應使用者 `company_id` 並撤銷其有效 refresh（全部成功或全部回滾）。
- 歷史：覆寫即消失，不另存歷史。

## 關聯文件

- [flows.md]：自動產生、查看與第二階段流程。
- [flows.md — 第二階段][flows-phase2]：排程輪替、手動操作與清空已綁定帳號。
- [data-rules.md]：資料規則。
- [permissions.md]：權限。
- [`companies` schema][companies-schema]：公司資料表結構。
- [`users` schema][users-schema]：使用者資料表結構。
- [ADR-0003]：180 天刷新與分階段決策。
- [lineAuth]：綁定驗證與重新綁定。
- [dataCleanup]：資料清理（不含憑證歷史）。
- [infoSecurity]：後續儲存與存取強化。
- [orgMaintenance]：公司主檔維護與建立公司。

[flows.md]: ./flows.md
[flows-phase2]: ./flows.md#第二階段
[data-rules.md]: ./data-rules.md
[binding-key-format]: ./data-rules.md#binding_key-格式與產生方式
[permissions.md]: ./permissions.md
[companies-schema]: ../../schemas/companies.md
[users-schema]: ../../schemas/users.md
[ADR-0003]: ../../decisions/ADR-0003-binding-key-refresh-180-days.md
[lineAuth]: ../lineAuth/overview.md
[dataCleanup]: ../dataCleanup/overview.md
[infoSecurity]: ../infoSecurity/overview.md
[orgMaintenance]: ../orgMaintenance/overview.md

[key-function-dependency]: ../../../apps/server/docs/architecture.md#key-生成函式的依賴方式

[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策
