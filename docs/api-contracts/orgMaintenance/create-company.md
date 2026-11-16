# 建立公司

> 建立待啟用的客戶公司，同時依憑證規則產生 Key；建立回應不帶 Key。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策寫入 Key 生成函式 `generateBindingKey()` 的位置與介面，同日工程師重新核准。前一版本：2026-11-05 依 DEC-009～DEC-022 同步適用決策，來源見 [入口]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍與 Endpoint

`POST /api/companies`。manager、admin 可建立客戶公司；內部公司只由 seed 建立，不接受 API 標記。認證及基本回應依 [common.md]。

## Request 與驗證

JSON body 只接受下列三個必填字串，無 query：

| 欄位 | 正規化與限制 |
| --- | --- |
| name | trim 後 1～100 字，全系統唯一 |
| displayName | trim 後 1～20 字，可重複；內部／客戶公司使用相同欄位 |
| code | trim、半形英文轉大寫後，符合 `^[A-Z0-9]{2,10}$`，全系統唯一 |

null、空白或型別／長度不符回 INVALID_REQUEST。不得提供 id、status、isInternal、bindingKey、稽核欄位或其他未定義欄位；不是忽略後建立。資料庫 code 的 VARCHAR(50) 容量不放寬 2～10 碼業務限制。

```json
{
  "name": "示範科技股份有限公司",
  "displayName": "示範科技(台南)",
  "code": " demoa "
}
```

## 行為約定

1. 後端依正規化後的值檢查名稱、代碼唯一性；若兩者皆重複，依 DEC-009 先回名稱衝突。並行建立仍須處理 DB 唯一約束，不能只查後寫而漏判。
2. 產生公司 UUID，以 pending 狀態建立客戶公司；不讓請求控制內部公司 UUID。`createId` 取操作者，createTime 依資料庫規範；updateId、updateTime 初始為 null。
3. 依 DEC-010，後端呼叫 `generateBindingKey()`（見 [後端架構][key-function-dependency]），同一建立操作必須寫入符合 [憑證規則]的非空、唯一 bindingKey；任一步失敗不留下部分公司。Key 的格式與重複處理依 [憑證規則]，不使用示範字串或 company code 代替。
4. 回 201，回應只投影 CompanySummary，對 manager、admin 都不帶 bindingKey；需要查看時重新取得公司列表，由維護後端直接查 DB。

本端點不撤銷 refresh、不呼叫 LINE、不建立人員，也不把公司直接設為 active。重複新增不視為狀態操作的冪等重送，依名稱／代碼唯一性拒絕。

## Response

HTTP 201，`data` 為 [CompanySummary]。

```json
{
  "success": true,
  "data": {
    "id": "10000000-0000-4000-8000-000000000001",
    "name": "示範科技股份有限公司",
    "displayName": "示範科技(台南)",
    "code": "DEMOA",
    "status": "pending",
    "isInternal": false,
    "activeProjectCount": 0,
    "createTime": "2026-11-04T09:00:00+08:00"
  }
}
```

## Error Code

| HTTP | code | 條件 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | 缺欄位、null、格式／長度錯誤、未知或禁止欄位 |
| 400 | COMPANY_NAME_CONFLICT | 正規化後公司名稱重複 |
| 400 | COMPANY_CODE_CONFLICT | 正規化後代碼重複 |
| 401 | UNAUTHORIZED | access 無效／過期 |
| 403 | FORBIDDEN | 角色不足 |
| 429 | TOO_MANY_REQUESTS | 共用限流觸發 |
| 500 | INTERNAL_SERVER_ERROR | 生成 Key、交易或資料庫寫入失敗 |

業務錯誤名稱與訊息依 [共通錯誤碼約定]。範例：

```json
{"success":false,"error":{"code":"COMPANY_CODE_CONFLICT","message":"公司代碼已存在"}}
```

失敗保留表單；成功後重取列表。列表重取失敗獨立提示，不重新送出 POST，避免將已成功建立誤判為失敗。

[key-function-dependency]: ../../../apps/server/docs/architecture.md#key-生成函式的依賴方式

[入口]: ./README.md
[common.md]: ./common.md
[憑證規則]: ../../modules/bindingCredentials/data-rules.md
[CompanySummary]: ./common.md#companysummary
[共通錯誤碼約定]: ./common.md#業務錯誤碼
