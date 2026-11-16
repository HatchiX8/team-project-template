# 查詢維護人員列表

> 共用查詢 API 支援客戶端與內部人員頁籤，提供表格及編輯初始值。
>
> **文件狀態：已核准。** 2026-11-05 依 DEC-009～DEC-022 同步適用決策，來源見 [入口]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍與 Endpoint

`GET /api/users`。只限 admin，跨公司查詢；manager 即使可查看 Key，也不能查詢此端點。認證依 [common.md]。

## Request

| 位置 | 欄位 | 型別 | 必填／預設 | 驗證 |
| --- | --- | --- | --- | --- |
| query | type | string | 必填 | customer、staff；無預設，不支援 all |
| query | keyword | string | 否；省略或 trim 後空值表示不篩選 | 單一字串；trim |
| query | page | string | 否；預設 1 | 共用分頁嚴格驗證 |
| query | pageSize | string | 否；預設 10 | 驗證成功後最大 100 |

無 body；不接受 companyId、roleId、status、任意 sort 或其他 query。路徑與 type／keyword 命名依 DEC-019／020；type 必填依 DEC-012，不因查詢 users 而提供建立人員功能。

```http
GET /api/users?type=staff&keyword=%E7%B3%BB%E7%B5%B1%E7%AE%A1%E7%90%86%E5%93%A1&page=1&pageSize=10
Authorization: Bearer <accessJWT>
```

## 查詢與驗證

- customer 查 roleId=user；staff 查 handler、manager、analyst、admin。不依 companyId 是否為 null 改變分類，不新增未綁定頁籤；重新綁定後依重設角色重新歸類。
- 包含 active 與 disabled 人員。company 為 null 仍列在依保留角色決定的清單，可依規則改姓名、啟停，不可改角色、直接指定公司或再次解除綁定。
- customer 的 keyword 對姓名或所屬公司 name 部分比對；未綁定者沒有公司名稱，不將 UI 的「未綁定」代成實際公司名稱搜尋。
- staff 的 keyword 對姓名或畫面角色名稱部分比對。後端使用下列穩定對照，不直接用 roles.name 的參考中文名稱；不要求前端先將搜尋文字換成 roleId。

| roleId | 維護畫面名稱／角色搜尋值 |
| --- | --- |
| handler | 一般人員 |
| manager | 專案負責人 |
| analyst | 分析人員 |
| admin | 系統管理員 |

keyword 為 trim 後整串、不區分英文大小寫的字串；任一指定欄位包含即可，不拆詞、不跨欄位串接。`%`、`_` 為一般字元。公司顯示名稱、LINE ID、Key 不在搜尋範圍。

依 createTime 降冪、id 升冪排序；total 與當頁資料使用相同類型及搜尋條件。分頁驗證、空清單與超頁處理依[共用規範]。

## Response

HTTP 200，data 為分頁結果；每列依 [PersonListItem]。company 的 id、name 隨人員列提供，不須下載全部公司清單才能顯示人員所屬公司。

customer 回應示例：

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "20000000-0000-4000-8000-000000000001",
        "name": "王小明",
        "roleId": "user",
        "status": "active",
        "company": {
          "id": "10000000-0000-4000-8000-000000000001",
          "name": "示範科技股份有限公司"
        },
        "createTime": "2026-11-04T09:00:00+08:00"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10
  }
}
```

staff 額外必帶 lastLoginAt、isSelf；下例為尚未有成功登入紀錄的未綁定人員，不代表新增或修改角色：

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "20000000-0000-4000-8000-000000000002",
        "name": "陳小華",
        "roleId": "handler",
        "status": "active",
        "company": null,
        "createTime": "2026-11-04T09:00:00+08:00",
        "lastLoginAt": null,
        "isSelf": false
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10
  }
}
```

customer 不提供綁定時間，也不以 createTime 冒充綁定時間；不帶 staff 專用的最近登入或本人標記。lastLoginAt 僅採成功登入事件，不含換票／失敗／一般請求，空值顯示 `—`。人名不含公司顯示名稱前綴。

## Error Code

| HTTP | code | 條件 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | type 缺漏／錯誤、未知 query、非字串 keyword、無效分頁或帶 body |
| 401 | UNAUTHORIZED | access 無效／過期 |
| 403 | FORBIDDEN | 非 admin |
| 429 | TOO_MANY_REQUESTS | 共用限流觸發 |
| 500 | INTERNAL_SERVER_ERROR | 查詢失敗 |

認證例外與訊息依 [common.md]。範例：

```json
{"success":false,"error":{"code":"FORBIDDEN","message":"您沒有執行此操作的權限"}}
```

## Web 行為

切換頁籤、keyword、pageSize 時回第 1 頁；空清單與查詢失敗分開呈現。未綁定 customer 的所屬公司顯示「未綁定」，staff 顯示未綁定標記；是否本人由 isSelf 判斷，不據此一律禁止操作。列表可直接預填表單，但送出時後端仍依當下資料檢查。

[入口]: ./README.md
[common.md]: ./common.md
[共用規範]: ../../project/conventions.md#分頁
[PersonListItem]: ./common.md#personlistitem
