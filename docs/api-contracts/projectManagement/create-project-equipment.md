# 新增專案設備

> 定義 `POST /api/projects/:projectId/equipments` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。

## 適用範圍與 Endpoint

`POST /api/projects/:projectId/equipments`。admin／manager；admin 可操作全系統，manager 僅可操作自己負責的專案。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| path | projectId | string | 必填 | 合法 UUID，不 trim |
| body | code | string | 必填 | trim 後非空、最多 50 個 Unicode 碼點；半形英文轉大寫，其他字元原樣比較 |
| body | name | string | 必填 | trim 後非空，最多 100 個 Unicode 碼點 |
| body | type | string | 必填 | 僅 hardware／software |

不接受 query；body 必須是 JSON 物件，拒絕未知欄位。

必填 `code, name, type`；專案須 active，同案代碼不可重複。

## 行為約定

設備固定屬於本案，跨案可使用相同代碼。交易內正規化與判重，不直接依賴 DB 預設定序；並行新增亦須確保唯一。停用專案先回 PROJECT_DISABLED，再判斷重複代碼。

## Response

HTTP 201；`success` 必有且為 true，`data` 必有且為 null。成功後重查設備清單；重查失敗只重試讀取，不自動重送新增。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
POST /api/projects/33333333-3333-4333-8333-333333333333/equipments
Content-Type: application/json

{"code":"eq-01","name":"示範設備","type":"hardware"}
```

HTTP 201：

```json
{"success":true,"data":null}
```

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

| HTTP | code | 條件 |
| --- | --- | --- |
| 404 | `PROJECT_NOT_FOUND` | 專案不存在或 manager 存取他案 |
| 400 | `PROJECT_DISABLED` | 專案 disabled，禁止新增設備／成員 |
| 400 | `EQUIPMENT_CODE_CONFLICT` | 正規化後與同案其他設備代碼重複 |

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
