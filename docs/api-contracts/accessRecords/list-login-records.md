# 查詢登入紀錄

> 系統管理員依條件分頁查詢登入成功與失敗的紀錄。
>
> **文件狀態：已核准。** 2026-11-06 依工程師逐題決策新增，2026-11-09 工程師核准；未實作或串接。

## 適用範圍與 Endpoint

`GET /api/access-records/login-records`。認證、共用參數、驗證與錯誤碼見 [API 一覽][readme]。

## Request

除[共用查詢參數][common-query]外，另接受：

| 欄位 | 型別 | 預設 | 驗證 |
| --- | --- | --- | --- |
| `status` | `success` \| `failed` | 不篩選 | 只接受這兩個值 |

時間區間比對 `loggedInAt`。

```http
GET /api/access-records/login-records?startTime=2026-11-01T00:00:00%2B08:00&endTime=2026-11-06T00:00:00%2B08:00&status=failed&page=1&pageSize=10
Authorization: Bearer <accessJWT>
```

## Response

HTTP 200，`items` 每列欄位如下：

| 欄位 | 型別 | 來源與語意 |
| --- | --- | --- |
| `id` | string | `login_records.id` |
| `userId` | string \| null | 對應的使用者；無法對應或使用者已硬刪除時為 `null` |
| `status` | `success` \| `failed` | 該次登入結果 |
| `failReason` | string \| null | 失敗時為 `錯誤代碼：文字簡述`；成功時為 `null` |
| `ip` | string \| null | 來源 IP，不遮罩 |
| `userAgent` | string \| null | HTTP User-Agent，不遮罩 |
| `loggedInAt` | string | 登入嘗試的業務時間 |

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "12345",
        "userId": "20000000-0000-4000-8000-000000000001",
        "status": "failed",
        "failReason": "ACCOUNT_DISABLED：帳號已停用",
        "ip": "203.0.113.10",
        "userAgent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Line/14.0.0",
        "loggedInAt": "2026-11-05T14:30:00+08:00"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10
  }
}
```

## 行為約定

- 排序固定為 `loggedInAt` 由新到舊，相同時再依 `id` 由大到小，不提供其他排序。
- 回傳全部紀錄，包含 `userId` 為 `null` 的列。傳 `userId` 篩選時，這些列不會出現。
- 換票、登出與引導綁定不會產生登入紀錄，寫入條件見 [accessRecords 資料規則][login-rules]。

## 關聯文件

- [API 一覽][readme]：認證、共用參數與錯誤碼。
- [accessRecords 資料規則][login-rules]：登入紀錄規則。
- [`login_records` schema][login-records-schema]：資料表結構。

[readme]: ./README.md
[common-query]: ./README.md#共用查詢參數
[login-rules]: ../../modules/accessRecords/data-rules.md#登入紀錄規則
[login-records-schema]: ../../schemas/login_records.md
