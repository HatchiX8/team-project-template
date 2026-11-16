# 查詢專案列表

> 定義 `GET /api/projects` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。

## 適用範圍與 Endpoint

`GET /api/projects`。admin／manager；列表依各自可見範圍查詢。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| query | keyword | string | 選填 | trim 後為空視同未提供；否則整串分別部分比對 name 或 code，英文不分大小寫，不拆詞、不跨欄位拼接 |
| query | companyId | string | 選填 | 合法 UUID，不 trim；僅 admin 可使用，省略不篩選，空字串拒絕 |
| query | page | 十進位整數字串 | 選填 | 選填，預設 1；完整驗證見 [共用分頁] |
| query | pageSize | 十進位整數字串 | 選填 | 選填，預設 10；合法值大於 100 時以 100 計，完整驗證見 [共用分頁] |

不接受 body。只接受上表列明的 query，未知欄位回 400／INVALID_REQUEST。

query 可含 `keyword`、`companyId`、`page`、`pageSize`；分頁依共用規範。keyword trim 後為空時不套用關鍵字條件，其他篩選與權限仍適用；非空時整串分別比對名稱或代碼，英文不分大小寫、部分比對，不拆詞、不跨欄位拼接；manager 帶 companyId 回 403；省略表示不篩選，空字串為無效 UUID，前端選「全部」時不傳。

## 行為約定

`total` 與 `items` 使用同一授權及篩選範圍；有效頁碼超出結果回 200 與空 items，不自動改頁。manager 的查看範圍依 managerUserId，不以登入者 companyId 替代。

## Response

HTTP 200；`data` 為 `{items: ProjectListItem[], total, page, pageSize}`；排序 `createTime DESC, id ASC`。欄位型別、必有／nullable 與空陣列語意見 [共通規則]。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
GET /api/projects?keyword=ABC&page=1&pageSize=10
```

HTTP 200：

```json
{"success":true,"data":{"items":[{"id":"33333333-3333-4333-8333-333333333333","code":"ABC-001","name":"示範專案","companyId":"11111111-1111-4111-8111-111111111111","companyName":"示範公司","companyStatus":"active","managerUserId":"22222222-2222-4222-8222-222222222222","managerName":"王小明","status":"active","memberCount":1}],"total":1,"page":1,"pageSize":10}}
```

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

| HTTP | code | 條件 |
| --- | --- | --- |
| 403 | `FORBIDDEN` | manager 帶 companyId 篩選 |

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
[共用分頁]: ../../project/conventions.md#分頁
