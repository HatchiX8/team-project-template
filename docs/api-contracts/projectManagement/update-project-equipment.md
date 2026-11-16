# 更新專案設備

> 定義 `PATCH /api/projects/:projectId/equipments/:equipmentId` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者於整組 API 帶讀後明確補核准本文件；契約內容未變更，既列未決事項維持未決，未驗證實作或測試。前一版本：草稿，依最新版工作包與既有契約整理。

## 適用範圍與 Endpoint

`PATCH /api/projects/:projectId/equipments/:equipmentId`。admin／manager；admin 可操作全系統，manager 僅可操作自己負責的專案。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| path | projectId | string | 必填 | 合法 UUID，不 trim |
| path | equipmentId | 正整數字串 | 必填 | 正整數列 ID；必須屬於指定專案 |
| body | code | string | 選填，省略保留 | trim 後非空、最多 50 個 Unicode 碼點；半形英文轉大寫，其他字元原樣比較 |
| body | name | string | 選填，省略保留 | trim 後非空，最多 100 個 Unicode 碼點 |
| body | type | string | 選填，省略保留 | 僅 hardware／software |

不接受 query；body 必須是 JSON 物件，拒絕未知欄位。至少提供一個允許欄位，`{}` 拒絕。

`code, name, type` 至少一欄；不得移轉專案。

## 行為約定

僅維護原設備，不接受 projectId 或移轉。判重排除設備本身；正規化後同值回成功但不改稽核。專案停用或設備已被引用不禁止編輯，引用限制適用於刪除。

每次寫入仍檢查最新 DB 授權與限制；最後成功寫入為準，不新增版本參數。更新成功後重查受影響區塊；若重查失敗，提示「操作成功，但資料更新失敗」，只重試讀取，不自動重送寫入。

通過適用檢查且正規化後同值，回成功但不改資料、更新人或更新時間；僅實際變更才適用的限制不套用同值操作。

## Response

HTTP 200；`data` 為 `null`。欄位型別、必有／nullable 與空陣列語意見 [共通規則]。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
PATCH /api/projects/33333333-3333-4333-8333-333333333333/equipments/1
Content-Type: application/json

{"name":"設備新名稱"}
```

HTTP 200：

```json
{"success":true,"data":null}
```

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

| HTTP | code | 條件 |
| --- | --- | --- |
| 404 | `PROJECT_NOT_FOUND` | 專案不存在或 manager 存取他案 |
| 404 | `PROJECT_EQUIPMENT_NOT_FOUND` | 設備列不存在或不屬指定專案 |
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
