# 改派專案負責人

> 定義 `PATCH /api/projects/:projectId/manager` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者於整組 API 帶讀後明確補核准本文件；契約內容未變更，既列未決事項維持未決，未驗證實作或測試。前一版本：草稿，依最新版工作包與既有契約整理。

## 適用範圍與 Endpoint

`PATCH /api/projects/:projectId/manager`。admin／manager；admin 可操作全系統，manager 僅可操作自己負責的專案。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| path | projectId | string | 必填 | 合法 UUID，不 trim |
| body | managerUserId | string | 必填 | 合法 UUID，不 trim；須指向有效 manager |

不接受 query；body 必須是 JSON 物件，拒絕未知欄位。

必填 `managerUserId`，實際變更時須為合格 manager；移交後原 manager 即失去查看權。

## 行為約定

新負責人須 active、已綁公司且 roleId 為 manager；專案或其公司非 active 時仍可改派。不自動加入成員、不建立移交表、不發送 LINE 通知。manager 移交他人成功立即失去本案查看與維護權，直接回列表重載；admin 留在詳情重查。

每次寫入仍檢查最新 DB 授權與限制；最後成功寫入為準，不新增版本參數。更新成功後重查受影響區塊；若重查失敗，提示「操作成功，但資料更新失敗」，只重試讀取，不自動重送寫入。

通過適用檢查且正規化後同值，回成功但不改資料、更新人或更新時間；僅實際變更才適用的限制不套用同值操作。

## Response

HTTP 200；`data` 為 `null`。欄位型別、必有／nullable 與空陣列語意見 [共通規則]。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
PATCH /api/projects/33333333-3333-4333-8333-333333333333/manager
Content-Type: application/json

{"managerUserId":"66666666-6666-4666-8666-666666666666"}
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
| 404 | `USER_NOT_FOUND` | 指定人員不存在 |
| 400 | `PROJECT_MANAGER_NOT_ELIGIBLE` | 指定人員不符合負責人資格 |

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
