# lineAuth — 權限

> LINE 身分驗證與「登入／綁定／Token／middleware」相關的權限骨架。
>
> **文件狀態：已核准。**

## 適用範圍

僅 lineAuth 的登入、綁定、換票、登出與受保護 API 的授權檢驗前置條件。不含帳號停用／再啟用／維運指派角色／清空 `company_id` 本體及停用／改角色／解除公司綁定時撤銷 refresh 寫入（見 [orgMaintenance]）。不含 `binding_key` 管理端與第二階段清綁定時撤銷 refresh 寫入（見 [bindingCredentials 權限][bindingCredentials-permissions]）。不含 `login_records` 查詢（見 [accessRecords]）。

## 登入（可否發票）

| 對象                                                                               | 可否簽發 access／refresh                               |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `status = 'active'`、`company_id` 非空、公司 `active`，LINE 身分一致               | 可                                                     |
| 公司非 `active` 或不存在                                                           | 不可（failed `login_records`）                         |
| 尚無 `users` 列                                                                    | 不可發票；回「需要首次綁定」；不寫 `login_records`     |
| `active` 且 `company_id` 為 `NULL`（第一階段：系統管理員在 [orgMaintenance] 清空） | 不可發票；回「需要重新綁定」；不寫 `login_records`     |
| `disabled`                                                                         | 不可（failed `login_records`；即使未綁定也不引導綁定） |

## 發起綁定

首次與重新綁定為同一對入口 API，由 Server 依下表 DB 狀態分支；客戶端不另選路徑。LIFF ID token 與綁定資料在同一請求提交。

| 對象                                                                                      | 可否發起綁定     |
| ----------------------------------------------------------------------------------------- | ---------------- |
| 尚無列（首次；須填名稱；內部公司寫 `handler`、客戶公司寫 `user`）                         | 可               |
| `active` 且 `company_id` 為 `NULL`（重新；不必填名稱；依公司類型重設角色，見 [flows.md]） | 可               |
| 已可登入之已綁定使用者                                                                    | 不可（應走登入） |
| `disabled`                                                                                | 不可             |

## 綁定前查詢公司

請求須攜帶 LIFF ID token，先通過 LINE 身分驗證；第一階段不限制次數。

| 對象                                           | 可否查詢             |
| ---------------------------------------------- | -------------------- |
| 尚無 `users` 列（首次）                        | 可                   |
| `active` 且 `company_id` 為 `NULL`（重新綁定） | 可                   |
| 已可登入之已綁定使用者                         | 不可（帳號已經綁定） |
| `disabled`                                     | 不可（帳號已停用）   |

## 受保護 API（middleware）

受保護請求先驗證 `Authorization: Bearer` token 的簽章、效期與 access 類型，再查最新使用者、角色及所屬公司狀態，業務授權以最新資料庫狀態為準。

| 條件                                           | 結果                                                                                                 |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 缺少 access、token 無效／過期或非 access 類型  | 401／`UNAUTHORIZED`；依既有換票流程處理                                                              |
| access 有效，使用者已停用                      | 403／`ACCOUNT_DISABLED`；帳號已停用，請聯絡系統管理員；不得自動換票                                  |
| access 有效，已綁定但所屬公司不存在或非 active | 403／`COMPANY_INACTIVE`；所屬公司目前無法使用，請聯絡系統管理員；不得自動換票                        |
| access 有效，查無帳號                          | 401／`UNAUTHORIZED`。前端依既有流程換票，收到 `REFRESH_TOKEN_INVALID` 後結束登入狀態並導向登入流程。 |
| access 有效，帳號未綁公司                      | 403／`ACCOUNT_UNBOUND`。帳號尚未綁定公司，請重新綁定。不得自動換票。                                 |
| access 有效且 DB 可登入                        | 以當下 `role_id` 進入業務權限判斷                                                                    |
| refresh 無效或使用者不可登入而呼叫換票         | 換票失敗；依既有換票契約處理，不以業務 API 的拒絕取代換票契約                                        |

`ACCOUNT_DISABLED`、`ACCOUNT_UNBOUND`、`COMPANY_INACTIVE` 的代碼與預設訊息沿用 [登入 API][login-contract]。

公共能力落點須遵守 [後端架構][server-architecture]；專案模組不得直接 import lineAuth 內部 service、repository 或 token。此處不新增跨資料夾依賴方向，具體公共能力拆分由 Developer 在既有架構內實作。

業務功能矩陣仍由各業務模組與 [`roles`][roles-schema] 定義；本檔只保證授權前身分與帳號狀態正確。

## 登出

登出不需要 access，也不檢查角色、使用者或公司狀態；只依 refresh cookie 處理，步驟見 [flows.md]「登出」。

| 請求                                       | 結果                                    |
| ------------------------------------------ | --------------------------------------- |
| 帶有效 refresh cookie                      | 撤銷該筆 refresh，清除 cookie，回傳成功 |
| 未帶 cookie，或 refresh 無效、過期、已撤銷 | 視為已登出，清除 cookie，回傳成功       |

## 資料可見範圍

- 不提供一般使用者「綁定紀錄清單」。
- 不在 Web 顯示 `binding_key` 明文。
- 綁定前查詢公司只回傳公司 ID、公司名稱、公司顯示名稱、身分（客戶或內部）與綁定金鑰；金鑰即使用者本次輸入的值。原有 LINE 身分驗證、可查詢對象與失敗順序不變。
- refresh JWT 僅 httpOnly cookie；前端記憶體只持 access。
- access JWT 同時包含該使用者所屬公司的顯示名稱與自己的原始姓名，內外部人員使用相同規則。Token 內容只供 Server 使用；前端從 API 回應的 `user` 取得這兩項資料，自行決定顯示位置，細節見 [data-rules.md]「名稱資料與前端顯示」。顯示資料不取代 DB 授權，也不增加查看其他公司或人員資料的權限。
- 稽核查詢見 [accessRecords]。

## 操作限制與拒絕情境

| 情境                                   | 預期結果                                                                                       |
| -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| LINE 身分請求無效（缺欄位／格式）      | 拒絕；不寫 `login_records`                                                                     |
| LINE 身分驗證失敗                      | 拒絕登入／綁定；failed `login_records`                                                         |
| 引導首次／重新綁定（未發票）           | 不寫 `login_records`                                                                           |
| 綁定失敗                               | 拒絕；不寫 `login_records`（身分驗證失敗除外）；種類見 [flows.md]                              |
| 綁定前查詢公司失敗                     | 拒絕；不寫 `login_records`（含 LINE 身分驗證失敗）；種類見 [flows.md]                          |
| access 401                             | 換票或重新登入；不寫 `login_records`                                                           |
| 換票（refresh 換發 access）成功        | 僅新 access；不延長 refresh；不寫 `login_records`                                              |
| 換票失敗                               | 不寫 `login_records`；對前端可導向重新 LINE 登入                                               |
| 停用／改角色後仍持舊 access            | 下一請求 middleware 查 DB 拒絕或改以新角色；refresh 已由對應模組撤銷，無法換票                 |
| `company_id` 被清空後仍持舊 access     | 下一請求 middleware 查 DB 拒絕（未綁定）；refresh 已由維護模組與清空公司同一交易撤銷，不能換票 |
| 登出後仍持舊 access                    | 已簽發的 access 不撤銷，到期前（最長 5 分鐘）仍可通過驗證；無法再換票                          |
| 第一階段已綁定使用者（Key 建立後不變） | 不受影響；照常登入與換票                                                                       |

## 綁定／登入完成後

綁定或登入成功：`status = 'active'`，並持有 access（5 分）與 refresh（3 天，每次登入新建一筆；可多台裝置同時登入）。停用、變更 `role_id` 或解除公司綁定後由 [orgMaintenance] 撤銷 refresh；重新綁定時不論角色是否有變，由本模組在同一操作內撤銷 refresh；第二階段憑證輪替／撤銷清綁定後由 [bindingCredentials] 撤銷 refresh（見 [flows.md]）。

## 關聯文件

- [登入 API][login-contract]：既有登入回應與帳號／公司拒絕訊息。
- [後端架構][server-architecture]：公共能力落點與模組依賴方向。
- [overview.md]：概覽。
- [flows.md]：流程與換票。
- [data-rules.md]：資料規則。
- [bindingCredentials 權限][bindingCredentials-permissions]：憑證管理端。
- [orgMaintenance]：維運、清空 `company_id` 與撤銷 refresh 寫入。
- [accessRecords]：登入稽核。
- [系統架構 — 身分驗證][architecture-auth]：總覽。
- [`roles` schema][roles-schema]：角色。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[bindingCredentials]: ../bindingCredentials/overview.md
[bindingCredentials-permissions]: ../bindingCredentials/permissions.md
[orgMaintenance]: ../orgMaintenance/overview.md
[accessRecords]: ../accessRecords/overview.md
[architecture-auth]: ../../project/architecture.md#身分驗證
[roles-schema]: ../../schemas/roles.md
[protected-rejection]: ../../api-contracts/lineAuth/login.md#受保護-api-的帳號狀態拒絕
[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策
[login-contract]: ../../api-contracts/lineAuth/login.md
[server-architecture]: ../../../apps/server/docs/architecture.md
