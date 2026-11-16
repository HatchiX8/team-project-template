# bindingCredentials — 資料規則

> 定義 `companies.binding_key` 的業務語意：寫入條件、唯一性、生命週期，以及與其他表的關係。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策寫入 Key 生成函式 `generateBindingKey()` 的位置與介面，同日工程師重新核准。前一版本：2026-11-05 依工程師決策將 `binding_key` 改為 16 碼、不含分隔符號，欄位定序改為區分大小寫，同日工程師重新核准。欄位型別、可空、UNIQUE 等 DB 約束見 schema，本檔不重列。先前版本依 2026-10-20 orgMaintenance 核對決策、2026-10-21 bindingCredentials 核對決策及 2026-11-04 `binding_key` 格式決策調整；2026-11-04 工程師核准。 依 DEC-010 同步建立公司呼叫本模組 Key 生成函式；既有查看角色與第二階段範圍維持；決策索引見 [API 決策][api-decisions]


## 適用範圍

適用於 `companies.binding_key` 的業務規則。跨表通用約定見 [`apps/server/docs/database.md`][database-docs]。

第一階段（第一版）只有建立公司時自動產生，以及 manager／admin 在維護頁查看／複製；後者由維護後端直接讀公司列，不呼叫憑證 API。第二階段的 180 天刷新與輪替對已綁定帳號的影響，以 [ADR-0003] 為準。格式與產生方式見下方 [`binding_key` 格式與產生方式][binding-key-format]。客戶公司與內部公司共用本機制，不另設內部代碼。

## 相關資料表

| 表 | Schema | 說明 |
| --- | --- | --- |
| `companies` | [`companies` schema][companies-schema] | 欄位 `binding_key`（可空、全表 UNIQUE；細節見 schema） |

不另建憑證表，亦不另存歷史憑證。

## 寫入與驗證

- `binding_key` 必須以明文寫入資料庫；禁止加密或雜湊儲存。
- 建立公司（含內部公司種子資料）時必須一併寫入一組非空 `binding_key`。維護建立公司依 DEC-010 呼叫 `generateBindingKey()`；函式位置與重複處理見 [`binding_key` 格式與產生方式][binding-key-format]。
- [lineAuth] 綁定時，使用者輸入必須等於目前欄位值（明文等值比對）。
- 寫入的非空值必須能被上述比對使用。字串格式與產生方式見 [`binding_key` 格式與產生方式][binding-key-format]。
- `binding_key` 與公司代碼 `code` 語意分離：禁止將 `code` 當作綁定憑證產生或驗證。

### `binding_key` 格式與產生方式

| 項目 | 規則 |
| --- | --- |
| 格式 | 16 碼隨機字元，不含 `-` 或其他分隔符號 |
| 字元 | 大小寫英文字母與數字，排除容易看錯的 `0`、`O`、`o`、`1`、`I`、`l`，共 56 種 |
| 產生方式 | 必須以 Node.js `crypto.randomInt` 逐碼產生，禁止使用 `Math.random` |
| 重複處理 | 寫入時違反 UNIQUE 限制就重新產生再寫入；生成函式只回傳字串、不讀寫資料庫，由寫入端處理 |
| 共用 | 種子資料與建立公司必須使用同一支產生函式 |
| 生成函式 | `apps/server/src/shared/binding-key.ts` 的 `generateBindingKey(): string`；不接收參數，回傳一組新的 `binding_key`；依賴方向見 [後端架構][key-function-dependency] |

格式範例（僅為示意，不是實際 Key）：`k7Qm3XpT9wHdR4zN`。

`binding_key` 欄位定序為 `utf8mb4_bin`（見 [`companies` schema][companies-schema]），所以 UNIQUE 限制區分大小寫：只差大小寫的兩組 Key 視為不同，可以同時存在。

## 唯一性

- 任一非空 `binding_key` 在業務上全表唯一；兩家公司不得共用同一有效憑證。UNIQUE 約束見 [`companies` schema][companies-schema]。
- 單欄設計：同一公司同一時間僅一把有效值；第二階段輪替即覆寫，舊值不保留。
- 第二階段撤銷後為 `NULL`；多筆 `NULL` 是否允許依引擎／schema。

## 生命週期與狀態語意

不另建狀態欄或狀態表；狀態由 `binding_key` 值表達。

第一階段（第一版）：

| 狀態 | 欄位語意 | 觸發 |
| --- | --- | --- |
| 生效中 | 非空明文 | 建立公司時自動產生 |

- Key 建立後第一版不再改變；公司停用與再啟用都沿用原本的 Key，不重新產生（公司狀態見 [orgMaintenance]）。
- 因 Key 不變，第一版不影響已綁定至該公司的使用者；`users.company_id` 只會由系統管理員在 [orgMaintenance] 清空。

第二階段：

| 狀態 | 欄位語意 | 觸發 |
| --- | --- | --- |
| 未核發 | `NULL` | 撤銷 |
| 已核發（生效中） | 非空明文 | 建立公司時自動產生，或手動核發 |
| 輪替 | 以新非空明文覆寫舊值 | 排程整批（每 180 天，僅 `status = active`）或系統管理員手動輪替 |

- 輪替後，綁定比對必須只接受目前欄位值；舊值立即失效且不另存。
- 撤銷必須將 `binding_key` 設為 `NULL`；重新核發前不可再綁。
- 輪替或撤銷時，**本模組**依公司 ID 將對應使用者的 `users.company_id` 設為 `NULL`（欄位可空，見 [`users` schema][users-schema]），並撤銷該批使用者有效 refresh（與清綁定全部成功或全部回滾；跨表寫入 `refresh_tokens`，不呼叫 [lineAuth]）；之後由 [lineAuth] 承接重新綁定驗證。
- 排程只處理 `companies.status = active` 的公司；步驟見 [flows.md]。取值見 [`companies` schema][companies-schema]。

## 跨表一致性

- `binding_key` 必須依附已存在的 `companies` 列；建立公司由 [orgMaintenance] 執行，Key 依本檔規則產生。
- 第二階段輪替／撤銷時清空 `users.company_id` 與撤銷 `refresh_tokens` 屬本模組寫入；第一階段 `company_id` 只會由系統管理員在 [orgMaintenance] 清空。
- [lineAuth] 依目前明文 `binding_key` 解析公司，並在綁定／重新綁定時寫入 `users.company_id` 與依公司類型的角色（見 [lineAuth 資料規則][lineAuth-data-rules]）。

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：流程。
- [permissions.md]：權限。
- [`companies` schema][companies-schema]：公司資料表結構。
- [`users` schema][users-schema]：使用者資料表結構。
- [ADR-0003]：第二階段刷新與已綁定帳號影響。
- [`apps/server/docs/database.md`][database-docs]：跨表通用約定。
- [lineAuth]：綁定驗證。
- [lineAuth 資料規則][lineAuth-data-rules]：綁定寫入規則。
- [orgMaintenance]：公司主檔維護。

[overview.md]: ./overview.md
[binding-key-format]: #binding_key-格式與產生方式
[key-function-dependency]: ../../../apps/server/docs/architecture.md#key-生成函式的依賴方式
[lineAuth-company-resolve]: ../lineAuth/flows.md#公司解析約定
[flows.md]: ./flows.md
[permissions.md]: ./permissions.md
[companies-schema]: ../../schemas/companies.md
[users-schema]: ../../schemas/users.md
[ADR-0003]: ../../decisions/ADR-0003-binding-key-refresh-180-days.md
[database-docs]: ../../../apps/server/docs/database.md
[lineAuth]: ../lineAuth/overview.md
[lineAuth-data-rules]: ../lineAuth/data-rules.md
[orgMaintenance]: ../orgMaintenance/overview.md

[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策
