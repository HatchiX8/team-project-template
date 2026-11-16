# 更新人員

> 以同一請求修改人員姓名、角色與狀態，資料更新與必要 refresh 撤銷全部成功或全部回滾。
>
> **文件狀態：已核准。** 2026-11-05 依 DEC-009～DEC-022 同步適用決策，來源見 [入口]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍與 Endpoint

`PATCH /api/users/:userId`。只限 admin，跨公司維護客戶與內部人員；UI 的內部人員啟停按鈕也以只帶 status 的同一端點處理，不另建人員啟停 API。

不因目標是本人就禁止；仍須通過當下授權、公司／角色資格、交接與最後可用 admin 保護。操作者自己降權或停用成功後，下一個請求可能因最新 DB 授權被拒，不能承諾一定能重取列表或重送成功。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填／限制 |
| --- | --- | --- | --- |
| path | userId | string | 必填，合法 UUID |
| body | name | string | 可省略；提供時 trim 後 1～100 字，允許同名，不額外限制字元 |
| body | roleId | string | 可省略；user、handler、manager、analyst、admin，且對應 roles 列存在 |
| body | status | string | 可省略；active、disabled |

無 query。只傳本次異動欄位，省略者保留；null 不代表清空，pending 非法。至少提供一個可編輯欄位；lineUserId、companyId、id、稽核欄位、type 與其他未知欄位一律 INVALID_REQUEST，不允許用一般 PATCH 清空或直接換公司。

```json
{"name":"王小明","roleId":"handler","status":"disabled"}
```

## 基本資格

- 查無目標回 USER_NOT_FOUND。name 只儲存原始姓名，不含公司前綴，不改 LINE 身分。
- 實際改角色時須仍綁定公司，否則 USER_COMPANY_UNBOUND；停用中的人員可以改角色。
- 客戶公司只能為 user；內部公司只能為 handler、manager、analyst、admin。不相容回 USER_ROLE_COMPANY_MISMATCH；合法 enum 但角色主檔不存在回 ROLE_NOT_FOUND。內部公司依集中固定 UUID 判斷，不接受呼叫端指定。
- 未綁定者仍可改姓名、停用／再啟用；人員所屬公司 disabled／pending 不妨礙 admin 再啟用該人員，但不代表該人因此可登入。

## 交易、保護順序與副作用

1. 依 DB 當下資料與本次提供欄位組成更新後的人員狀態，只有實際變更 roleId 才算角色異動；不能因重送相同 roleId 就撤銷 refresh。
2. 實際改角色或 active→disabled 時，在同一交易內檢查下列適用限制，依序回第一個阻擋原因。單純改姓名、disabled→active 不平白套用交接限制。

| 順序 | 條件 | 本次異動何時拒絕 | 錯誤碼 |
| --- | --- | --- | --- |
| 1 | 操作後無可用 admin；可用定義為 roleId=admin、status=active、companyId 非 null | 實際改角色或停用會移除最後可用 admin | LAST_AVAILABLE_ADMIN |
| 2 | 仍是任一專案負責人，包括停用專案 | 停用，或改為非 manager | USER_IS_PROJECT_MANAGER |
| 3 | 仍是任一專案成員，不分專案啟停 | 停用，或改為 manager／analyst | USER_IS_PROJECT_MEMBER |
| 4 | 仍是未結回報單目前承接者 | 停用，或改為 manager／analyst | USER_HAS_OPEN_REPORT_ASSIGNMENTS |

承接者條件限 processing 或 completed 且仍可駁回，不含尚無承接者的 pending；可駁回為 completeTime 起 24 小時內且 rejectQuota 大於 0。客戶只是未結回報單的回報人時仍可停用，不誤用承接者限制。

3. 同筆更新的所有欄位全部成功或全部回滾。例如姓名有效但角色被交接條件拒絕，姓名也不能寫入。交易需防止並行操作使可用 admin 歸零，不以舊表單或最後寫入政策取代業務保護。
4. 實際停用或改角色，維護 repository 一併撤銷該人所有有效 refresh（revokedAt 為 null 且 expiresAt 大於當下），與全部人員欄位同成同敗；不呼叫 lineAuth。只改姓名或再啟用不撤銷。
5. 實際停用的交易完成後，取消該人 LINE rich menu 個別連結；LINE 失敗只記 Log，不回滾或回報主操作失敗，下次登入再處理。改姓名、改角色不改選單，再啟用不立即連結。

只有實際異動才更新 updateId／updateTime。狀態已是目標的重送回 200，不重複稽核／撤銷／LINE 操作；若同一請求另有姓名或角色實際異動，仍要處理其餘欄位及適用檢查，不能整筆提前回成功。所有提供值正規化後均與當下值相同時，依 DEC-017 回 200、data: null 且無異動；仍須通過認證、授權、目標存在性與適用驗證。

不增加版本比對。不同欄位只更新傳入部分；同欄位以最後成功寫入為準。限制檢查、更新與撤銷仍須以交易維持一致。

## Response

HTTP 200，`data: null`；更新失敗不得部分成功。

```json
{"success":true,"data":null}
```

## Error Code

| HTTP | code | 條件 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | ID／body／enum／長度錯誤、null、無更新欄位或禁止／未知欄位 |
| 404 | USER_NOT_FOUND | 查無人員 |
| 400 | USER_COMPANY_UNBOUND | 未綁定者實際改角色 |
| 400 | USER_ROLE_COMPANY_MISMATCH | 新角色與公司類型不符 |
| 400 | ROLE_NOT_FOUND | 角色主檔不存在 |
| 400 | LAST_AVAILABLE_ADMIN | 移除最後可用 admin |
| 400 | USER_IS_PROJECT_MANAGER | 尚須負責人交接 |
| 400 | USER_IS_PROJECT_MEMBER | 尚須解除成員指派 |
| 400 | USER_HAS_OPEN_REPORT_ASSIGNMENTS | 尚須承接交接 |
| 401 | UNAUTHORIZED | access 無效／過期 |
| 403 | FORBIDDEN | 非 admin |
| 429 | TOO_MANY_REQUESTS | 共用限流觸發 |
| 500 | INTERNAL_SERVER_ERROR | DB 檢查／更新或 refresh 撤銷無法完成，交易回滾 |

認證例外與訊息依 [common.md]。例如：

```json
{"success":false,"error":{"code":"LAST_AVAILABLE_ADMIN","message":"操作後必須保留至少一位可用系統管理員"}}
```

寫入失敗保留表單並顯示原因。成功後重取列表；重取失敗或自己已失去人員權限，不能誤報原本更新失敗，也不能因此重送寫入。

[入口]: ./README.md
[common.md]: ./common.md
