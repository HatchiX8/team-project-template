# 查詢 API 超限紀錄

> 系統管理員依條件分頁查詢各路由在分鐘窗內因超限被拒絕的聚合紀錄。
>
> **文件狀態：已核准。** 2026-11-06 依工程師逐題決策新增，2026-11-09 工程師核准；未實作或串接。

## 適用範圍與 Endpoint

`GET /api/access-records/api-request-records`。認證、共用參數、驗證與錯誤碼見 [API 一覽][readme]。

## Request

除[共用查詢參數][common-query]外，另接受：

| 欄位 | 型別 | 預設 | 驗證 |
| --- | --- | --- | --- |
| `route` | string | 不篩選 | 1～200 字元；精確比對正規化路由，例如 `/api/reports/:id`；不驗證路由是否存在，才查得到後備值 `/unknown` |

時間區間比對 `windowStart`。

```http
GET /api/access-records/api-request-records?route=%2Fapi%2Freports%2F%3Aid&page=1&pageSize=10
Authorization: Bearer <accessJWT>
```

## Response

HTTP 200，`items` 每列欄位如下：

| 欄位 | 型別 | 來源與語意 |
| --- | --- | --- |
| `id` | string | `api_request_records.id` |
| `userId` | string \| null | 已認證的使用者；未登入時為 `null`；使用者硬刪除後仍保留原值 |
| `ip` | string | 來源 IP，不遮罩；無法解析時為 `unknown` |
| `route` | string | 正規化路由；無法取得時為 `/unknown` |
| `windowStart` | string | 該分鐘窗的起點，秒與毫秒為零 |
| `requestCount` | number | 該路由在該分鐘窗因超限被拒絕的累計次數 |

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "678",
        "userId": "20000000-0000-4000-8000-000000000001",
        "ip": "203.0.113.10",
        "route": "/api/reports/:id",
        "windowStart": "2026-11-05T14:30:00+08:00",
        "requestCount": 3
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10
  }
}
```

## 行為約定

- 排序固定為 `windowStart` 由新到舊，相同時再依 `id` 由大到小，不提供其他排序。
- `requestCount` 不是全路由總次數，也不含超限前放行的請求，定義見[超限紀錄次數定義][count-rules]。
- 紀錄採盡力寫入，可能缺列或次數未更新。本 API 的結果不是完整的流量或拒絕統計。
- 同一分鐘窗內再次查詢，`requestCount` 可能變大。

## 關聯文件

- [API 一覽][readme]：認證、共用參數與錯誤碼。
- [超限紀錄次數定義][count-rules]：`requestCount` 語意。
- [`api_request_records` schema][api-request-records-schema]：資料表結構。

[readme]: ./README.md
[common-query]: ./README.md#共用查詢參數
[count-rules]: ../../modules/accessRecords/data-rules.md#超限紀錄次數定義
[api-request-records-schema]: ../../schemas/api_request_records.md
