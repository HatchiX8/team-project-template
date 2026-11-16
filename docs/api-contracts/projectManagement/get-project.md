# 查詢專案主檔

> 定義 `GET /api/projects/:projectId` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者於整組 API 帶讀後明確補核准本文件；契約內容未變更，既列未決事項維持未決，未驗證實作或測試。前一版本：草稿，依最新版工作包與既有契約整理。

## 適用範圍與 Endpoint

`GET /api/projects/:projectId`。admin／manager；admin 可操作全系統，manager 僅可操作自己負責的專案。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| path | projectId | string | 必填 | 合法 UUID，不 trim |

不接受 body。不接受 query。

無 query。

## 行為約定

只回主檔，不夾帶成員與設備；三區獨立查詢。主檔 403／404 時停止顯示整個詳情，不當作空資料。reportCount 為全部狀態回報單總數。

## Response

HTTP 200；`data` 為 `ProjectDetail`。欄位型別、必有／nullable 與空陣列語意見 [共通規則]。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
GET /api/projects/33333333-3333-4333-8333-333333333333
```

HTTP 200：

```json
{"success":true,"data":{"id":"33333333-3333-4333-8333-333333333333","code":"ABC-001","name":"示範專案","companyId":"11111111-1111-4111-8111-111111111111","companyName":"示範公司","companyStatus":"active","managerUserId":"22222222-2222-4222-8222-222222222222","managerName":"王小明","status":"active","startDate":"2026-11-06","endDate":null,"description":null,"reportCount":0}}
```

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

| HTTP | code | 條件 |
| --- | --- | --- |
| 404 | `PROJECT_NOT_FOUND` | 專案不存在或 manager 存取他案 |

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
