# 解除人員公司綁定

> 獨立清空人員所屬公司，保留帳號及歷史資料，由本人重新綁定。
>
> **文件狀態：已核准。** 2026-11-05 依 DEC-009～DEC-022 同步適用決策，來源見 [入口]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍與 Endpoint

`POST /api/users/:userId/unbind-company`。只限 admin，適用已綁定的客戶與內部人員，包括 disabled 人員；不因目標是自己就一律拒絕。

## Request 與驗證

path 的 userId 必填，為合法 UUID。無 query；body 可不提供或為空 JSON 物件，不接受 companyId、name、roleId、status、reason 或任何其他欄位。此操作不與一般人員表單合併。

```http
POST /api/users/20000000-0000-4000-8000-000000000001/unbind-company
Authorization: Bearer <accessJWT>
```

## 行為約定

1. 驗證登入、admin 權限、請求及人員存在性；已是 companyId=null 時回 USER_COMPANY_UNBOUND，不以「狀態重送成功」規則接受再次解除綁定。
2. 在同一交易內檢查並清空公司，拒絕順序為：最後可用 admin → 仍是任一專案負責人 → 任一專案成員 → 未結回報單目前承接者。包括 disabled 專案，承接者與可駁回期限定義沿用[人員更新]及[資料規則]。
3. 將 users.company_id 寫為 null，並記錄 updateId／updateTime；同一交易由維護 repository 撤銷該人所有有效 refresh（revokedAt 為 null 且 expiresAt 大於當下），與清空公司全部成功或全部回滾，不呼叫 lineAuth。保留 id、lineUserId、name、roleId、status、歷史回報與公司 Key。不直接移往另一公司，不刪除帳號或 LINE 身分。
4. 依 DEC-014，舊 refresh 因撤銷而不能換票；舊 access 不因 refresh 撤銷而改寫，受保護 API 仍依最新 DB 綁定狀態拒絕，與 access 無效的 401 區分。本人後續登入由 lineAuth 引導重新綁定與角色重設，本端點不代為執行。
5. 交易成功後取消 LINE rich menu 個別連結。LINE 失敗記 Log，主操作仍成功、不回滾；下次登入依 lineAuth 流程重試。

未綁定人員仍依保留角色列在 customer／staff 清單；可改姓名、啟停，不可改角色或再次解除。兩個解除綁定請求並行時，只能有第一個實際清空者成功，另一個依交易中看到的最新未綁定狀態拒絕；不增加版本比對。

## Response

HTTP 200，`data: null`；不帶 Key、Token 或完整帳號資料。

```json
{"success":true,"data":null}
```

## Error Code

| HTTP | code | 條件 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | ID、query、body 或未知欄位錯誤 |
| 404 | USER_NOT_FOUND | 查無人員 |
| 400 | USER_COMPANY_UNBOUND | 已未綁定，包含重送與並行請求的第二次解除 |
| 400 | LAST_AVAILABLE_ADMIN | 清空後無可用 admin |
| 400 | USER_IS_PROJECT_MANAGER | 仍是任一專案負責人 |
| 400 | USER_IS_PROJECT_MEMBER | 仍有成員指派 |
| 400 | USER_HAS_OPEN_REPORT_ASSIGNMENTS | 仍須完成承接交接 |
| 401 | UNAUTHORIZED | access 無效／過期 |
| 403 | FORBIDDEN | 非 admin |
| 429 | TOO_MANY_REQUESTS | 共用限流觸發 |
| 500 | INTERNAL_SERVER_ERROR | DB 檢查、清空或 refresh 撤銷失敗，交易回滾；LINE 取消失敗不屬此錯誤 |

訊息與認證例外依 [common.md]。例如：

```json
{"success":false,"error":{"code":"USER_COMPANY_UNBOUND","message":"人員尚未綁定公司，無法執行此操作"}}
```

純文字確認失敗保留列表並提示原因；成功後重取當頁列表，不能因對方仍出現在原頁籤就誤以為操作失敗。若操作自己而失去授權，重取失敗與已成功清空的結果須分開處理。

[入口]: ./README.md
[人員更新]: ./update-user.md#交易保護順序與副作用
[資料規則]: ../../modules/orgMaintenance/data-rules.md
[common.md]: ./common.md
