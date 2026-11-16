# 建立專案

> 定義 `POST /api/projects` 的請求、回應與限制，供前後端串接及驗收使用。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。

## 適用範圍與 Endpoint

`POST /api/projects`。admin／manager；manager 建案權不要求先負責既有專案。

認證、格式與共用拒絕一併適用 [共通規則]；本檔與共通文件合併閱讀，不代表 API 已實作。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填 | 驗證 |
| --- | --- | --- | --- | --- |
| body | companyId | string | 必填 | 合法 UUID，不 trim |
| body | managerUserId | string | 必填 | 合法 UUID，不 trim；須指向有效 manager |
| body | name | string | 必填 | trim 後非空，最多 100 個 Unicode 碼點；不強制唯一 |
| body | startDate | string | 必填 | 有效 YYYY-MM-DD，允許過去日期 |
| body | endDate | string 或 null | 選填，省略為 null | 有效 YYYY-MM-DD，不得早於 startDate；null 清空，空字串拒絕 |
| body | description | string 或 null | 選填，省略為 null | trim 後空內容轉 null；保留中間換行與縮排，儲存內容最多 65,535 UTF-8 bytes |

不接受 query；body 必須是 JSON 物件，拒絕未知欄位。

必填 `companyId, managerUserId, name, startDate`；`endDate, description` 可省略或 null；禁止 code、status。公司 active；manager 僅可選客戶公司且負責人為自己；admin 可選 active 客戶公司並指定合格 manager；所有角色均不得選內部公司。建立為 active。

## 行為約定

manager 可替任一 active 客戶公司建立，不受自己的公司歸屬限制；負責人必須是自己。admin 可選 active 客戶公司並指定合格 manager。建立一律 active，不自動新增負責人的成員列，不發送 LINE 通知。交易發號見 [共通規則]；不做請求去重，結果不明先查列表，不自動重送。

## Response

HTTP 201；`success` 必有且為 true，`data` 必有且為 null。前端不使用新增物件，成功後顯示提示、關閉建立表單並重查列表；若重查失敗，只重試讀取，不重送新增。

## 請求與成功回應範例

範例互相獨立；ID 與資料為示意。實際請求帶 `Authorization: Bearer <accessToken>`。

```http
POST /api/projects
Content-Type: application/json

{"companyId":"11111111-1111-4111-8111-111111111111","managerUserId":"22222222-2222-4222-8222-222222222222","name":"示範專案","startDate":"2026-11-06","endDate":null,"description":null}
```

HTTP 201：

```json
{"success":true,"data":null}
```

## Error Code

除下列情境外，一併適用 [共通規則] 的格式、認證、越權、限流與系統錯誤；預設訊息集中於共通文件。

| HTTP | code | 條件 |
| --- | --- | --- |
| 404 | `COMPANY_NOT_FOUND` | 指定公司不存在 |
| 404 | `USER_NOT_FOUND` | 指定人員不存在 |
| 400 | `PROJECT_COMPANY_INACTIVE` | 建立時指定公司非 active |
| 400 | `PROJECT_MANAGER_NOT_ELIGIBLE` | 指定人員不符合負責人資格 |
| 400 | `PROJECT_COMPANY_NOT_ELIGIBLE` | 指定內部公司，所有角色均拒絕 |
| 403 | `FORBIDDEN` | manager 建案指定他人負責 |

失敗回應示例（HTTP 404）：

```json
{
  "success": false,
  "error": {
    "code": "COMPANY_NOT_FOUND",
    "message": "找不到公司"
  }
}
```

## 關聯文件

- [入口]：端點索引與文件閱讀順序。
- [共通規則]：認證、回應型別、錯誤訊息與並行限制。

[入口]: ./README.md
[共通規則]: ./common.md
