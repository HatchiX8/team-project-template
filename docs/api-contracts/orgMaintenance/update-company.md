# 更新公司名稱

> 修改公司名稱或公司顯示名稱；不改代碼、狀態或 Key。
>
> **文件狀態：已核准。** 2026-11-05 依 DEC-009～DEC-022 同步適用決策，來源見 [入口]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍與 Endpoint

`PATCH /api/companies/:companyId`。manager、admin 可編輯全部公司，包括內部公司與 pending／disabled 公司。狀態更新另見 [update-company-status.md]。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填／限制 |
| --- | --- | --- | --- |
| path | companyId | string | 必填，合法 UUID |
| body | name | string | 可省略；提供時 trim 後 1～100 字，全系統唯一 |
| body | displayName | string | 可省略；提供時 trim 後 1～20 字，可重複 |

無 query。只傳異動欄位，省略者保留原值；null 不表示清空。至少提供一個可編輯欄位，空 body／空物件拒絕。傳入 code 即使與原值相同也拒絕，status、bindingKey、isInternal 與其他欄位亦回 400／INVALID_REQUEST。

```json
{"displayName":"示範科技(高雄)"}
```

## 行為約定

- 查無目標回 COMPANY_NOT_FOUND。名稱與自身原值相同不視為重複；與其他公司衝突才回 COMPANY_NAME_CONFLICT，仍須處理 DB 唯一約束競爭。
- 僅更新提供的欄位；同欄位並行修改以最後成功寫入者為準，不帶版本。實際異動時依基礎四欄寫 updateId／updateTime；正規化後全與目前值相同時，依 DEC-017 回 200、data: null，且不重寫稽核；仍須通過認證、授權、目標存在性與適用驗證。
- 不改既有人員姓名，不把公司前綴寫入 users.name，不撤銷 refresh。既有 JWT 不回寫；下次登入／綁定／換票簽發 access 時才取得新顯示名稱，依 [lineAuth 名稱規則]。
- 不改 code、公司狀態、bindingKey 或所屬人員／專案，也不呼叫 LINE。

## Response

HTTP 200，`data: null`，前端依列表資料重新呈現；不在異動回應帶 Key。

```json
{"success":true,"data":null}
```

## Error Code

| HTTP | code | 條件 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | ID、body 格式錯誤、無更新欄位、null、未知／禁止欄位 |
| 400 | COMPANY_NAME_CONFLICT | 與其他公司名稱重複 |
| 404 | COMPANY_NOT_FOUND | 合法 ID 查無公司 |
| 401 | UNAUTHORIZED | access 無效／過期 |
| 403 | FORBIDDEN | 角色不足 |
| 429 | TOO_MANY_REQUESTS | 共用限流觸發 |
| 500 | INTERNAL_SERVER_ERROR | 更新失敗 |

訊息及認證例外依 [common.md]。範例：

```json
{"success":false,"error":{"code":"COMPANY_NAME_CONFLICT","message":"公司名稱已存在"}}
```

寫入失敗保留輸入；成功重取列表，重取失敗另行提示，不因重取失敗再次 PATCH。

[入口]: ./README.md
[update-company-status.md]: ./update-company-status.md
[lineAuth 名稱規則]: ../../modules/lineAuth/data-rules.md#名稱資料與前端顯示
[common.md]: ./common.md
