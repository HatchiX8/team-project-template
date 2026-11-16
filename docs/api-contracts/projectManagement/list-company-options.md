# 查詢公司候選

> 定義 `GET /api/projects/company-options` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。

## 適用範圍與 Endpoint

`GET /api/projects/company-options`。admin／manager；可查詢完整候選，不要求先負責既有專案。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

無 path、query、body 參數。

不接受 body。不接受 query。

無 query；完整公司簡表。

## 行為約定

後端排除內部公司，只回傳包含 active、pending、disabled 客戶公司的完整簡表，畫面依操作篩選；不擴大 manager 對專案的可見範圍。不回傳 lastProjectSequence、isInternal 或公司綁定憑證。內部公司依 [內部公司辨識] 的固定 UUID 由後端排除；不新增 DB 公司類型欄位。其他模組的 isInternal 回應與辨識規則不受本端點移除欄位影響。

## Response

HTTP 200；`data` 為 `CompanyOption[]`，依 name、id 排序。欄位型別、必有／nullable 與空陣列語意見 [共通規則]。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
GET /api/projects/company-options
```

HTTP 200：

```json
{"success":true,"data":[{"id":"11111111-1111-4111-8111-111111111111","name":"示範公司","status":"active"}]}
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

[內部公司辨識]: ../../modules/orgMaintenance/data-rules.md#內部公司辨識
