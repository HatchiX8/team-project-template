# 變更專案公司

> 定義 `PATCH /api/projects/:projectId/company` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。

## 適用範圍與 Endpoint

`PATCH /api/projects/:projectId/company`。僅 admin 可操作。manager 無變更公司權限。通過認證與最新帳號狀態檢查後先檢查端點角色，非 admin 一律回 403／FORBIDDEN，不查專案；admin 才檢查專案是否存在。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| path | projectId | string | 必填 | 合法 UUID，不 trim |
| body | companyId | string | 必填 | 合法 UUID，不 trim |

不接受 query；body 必須是 JSON 物件，拒絕未知欄位。

必填 `companyId`；僅 admin；實際變更時新公司為 active 客戶公司且專案不得有回報單，並重新發號。

## 行為約定

實際變更時，新公司須為 active 客戶公司，且專案不得有任何狀態的回報單；內部公司一律拒絕。交易內依目標公司重新發號及更新 code；原公司進度不減，不保留原專案代碼。同公司同值不取號、不改資料與稽核，亦不套用僅實際變更才適用的限制。

每次寫入仍檢查最新 DB 授權與限制；最後成功寫入為準，不新增版本參數。更新成功後重查受影響區塊；若重查失敗，提示「操作成功，但資料更新失敗」，只重試讀取，不自動重送寫入。

通過適用檢查且正規化後同值，回成功但不改資料、更新人或更新時間；僅實際變更才適用的限制不套用同值操作。

## Response

HTTP 200；`data` 為 `null`。欄位型別、必有／nullable 與空陣列語意見 [共通規則]。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
PATCH /api/projects/33333333-3333-4333-8333-333333333333/company
Content-Type: application/json

{"companyId":"55555555-5555-4555-8555-555555555555"}
```

HTTP 200：

```json
{"success":true,"data":null}
```

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

| HTTP | code | 條件 |
| --- | --- | --- |
| 404 | `PROJECT_NOT_FOUND` | admin 通過角色檢查後，專案不存在 |
| 404 | `COMPANY_NOT_FOUND` | 指定公司不存在 |
| 400 | `PROJECT_COMPANY_INACTIVE` | 實際變更時目標公司非 active |
| 400 | `PROJECT_HAS_REPORTS` | 實際變更公司時專案有任一狀態回報單 |
| 400 | `PROJECT_COMPANY_NOT_ELIGIBLE` | 實際變更時目標為內部公司 |
| 403 | `FORBIDDEN` | manager 或其他非 admin 角色呼叫；先於專案查詢拒絕 |

失敗回應示例（HTTP 404）：

```json
{
  "success": false,
  "error": {
    "code": "PROJECT_NOT_FOUND",
    "message": "找不到專案"
  }
}
```

## 關聯文件

- [入口]：端點索引與文件閱讀順序。
- [共通規則]：認證、回應型別、錯誤訊息與並行限制。

[入口]: ./README.md
[共通規則]: ./common.md
