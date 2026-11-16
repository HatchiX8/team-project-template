# 查詢可指派人員

> 定義 `GET /api/projects/assignable-users` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。

## 適用範圍與 Endpoint

`GET /api/projects/assignable-users`。admin／manager；可查詢完整候選，不要求先負責既有專案。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| query | type | string | 必填 | 僅 member／manager，不 trim |

不接受 body。query 只允許 type；未知欄位回 400／INVALID_REQUEST。

必填 query `type=member` 或 `type=manager`；有效使用者為 active 且已綁公司；member 為 handler／admin，manager 為 manager；不排除已加入者。

## 行為約定

有效使用者指 users.status 為 active 且 companyId 非 null。member 列 handler／admin，manager 列 manager。不依專案排除已指派者；前端使用完整成員清單隱藏重複候選，寫入仍須重驗。

## Response

HTTP 200；`data` 為 `UserOption[]`，依 name、id 排序。欄位型別、必有／nullable 與空陣列語意見 [共通規則]。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
GET /api/projects/assignable-users?type=member
```

HTTP 200：

```json
{"success":true,"data":[{"id":"44444444-4444-4444-8444-444444444444","name":"陳大明","roleId":"handler"}]}
```

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

本端點無額外專用業務錯誤碼。

失敗回應示例（HTTP 403）：

```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "您沒有執行此操作的權限"
  }
}
```

## 關聯文件

- [入口]：端點索引與文件閱讀順序。
- [共通規則]：認證、回應型別、錯誤訊息與並行限制。

[入口]: ./README.md
[共通規則]: ./common.md
