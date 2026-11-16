# 查詢公司列表

> 提供維護頁公司表格、編輯初始值與綁定 Key。
>
> **文件狀態：已核准。** 2026-11-05 依 DEC-009～DEC-022 同步適用決策，來源見 [入口]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍與 Endpoint

`GET /api/companies`。manager、admin 均可查全部公司，不依負責專案縮限；其他角色回 403。認證依 [共通約定]。

## Request

| 位置 | 欄位 | 型別 | 必填／預設 | 驗證 |
| --- | --- | --- | --- | --- |
| query | keyword | string | 否；省略或 trim 後空字串表示不篩選 | 單一字串；移除首尾空白 |
| query | page | string | 否；預設 1 | 沿用共用分頁嚴格驗證 |
| query | pageSize | string | 否；預設 10 | 驗證成功後最大 100 |

無 body；不接受其他 query、狀態篩選、任意 sort、companyId、操作者或角色參數。不得把前端傳來的 admin 字串當成授權。

## 查詢與驗證

- 後端以整串 keyword 對公司 name 或 code 做不區分英文大小寫的部分比對；任一欄位符合即可。不拆詞、不把兩欄串接，不搜尋 displayName 或 bindingKey。`%`、`_` 依一般字元比對，不當作呼叫者指定的 SQL 萬用字元。
- 無狀態篩選時包含 pending、active、disabled 與內部公司。
- 依 createTime 降冪、id 升冪穩定排序；先套同一搜尋條件算 total，再取得當頁 items。分頁解析、超頁回空陣列依[共用規範]。
- 維護後端查公司資料庫列並投影 bindingKey，manager 與 admin 相同；不另呼叫憑證模組 API，不新增單筆／批次 Key 查詢端點。
- activeProjectCount 為該公司的 active 專案筆數；不是是否允許停用的完整判斷，操作時仍須重新檢查未結回報單等條件。

## Response

HTTP 200；`data` 為共用分頁結果，items 的每筆使用 [CompanyListItem]。必帶 name、displayName、code、bindingKey、status、isInternal、activeProjectCount 與 createTime，不回傳整個 Prisma model。

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "10000000-0000-4000-8000-000000000001",
        "name": "示範科技股份有限公司",
        "displayName": "示範科技(台南)",
        "code": "DEMOA",
        "bindingKey": "ExampleKeyOnly01",
        "status": "active",
        "isInternal": false,
        "activeProjectCount": 2,
        "createTime": "2026-11-04T09:00:00+08:00"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10
  }
}
```

Key 為示意，不凍結生成格式。無結果回 `items: []`、total 0；有效頁碼超出範圍仍回 200 並保留該 page 及實際 total，不自動改頁。

## Error Code

| HTTP | code | 條件 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | 未知欄位、非字串 keyword、無效分頁或帶 body |
| 401 | UNAUTHORIZED | access 無效／過期 |
| 403 | FORBIDDEN | 非 manager、admin |
| 429 | TOO_MANY_REQUESTS | 共用限流觸發，門檻不由本契約另定 |
| 500 | INTERNAL_SERVER_ERROR | 查詢失敗 |

訊息與 middleware 的帳號不可登情境依 [共通錯誤約定]。範例：

```json
{"success":false,"error":{"code":"INVALID_REQUEST","message":"請求資料格式錯誤"}}
```

## 行為約定

切換頁籤、keyword 或 pageSize 時，Web 回第 1 頁；查詢失敗顯示錯誤，不冒稱空資料。表格公司名稱右側呈現 displayName；兩角色均有 Key 與複製操作。Key 為 null 時顯示 `—` 且不能複製，不存 localStorage 或 Log。本查詢不產生／異動 Key、refresh、LINE 選單或稽核欄位。

[入口]: ./README.md
[共通約定]: ./common.md#認證與授權
[共用規範]: ../../project/conventions.md#分頁
[CompanyListItem]: ./common.md#companysummary
[共通錯誤約定]: ./common.md
