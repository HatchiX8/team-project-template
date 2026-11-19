# 查詢通用人員列表

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

定義 GET /api/users，僅 admin；認證、DTO 與錯誤依 [共通約定]。

## Request

| query | 預設／驗證 |
| --- | --- |
| keyword | 非必填，單一字串，trim 後空值不篩選；對 name 部分比對 |
| page | 非必填，預設 1，共用分頁驗證 |
| pageSize | 非必填，預設 10、上限 100，共用分頁驗證 |

無 body。不接受 type、companyId、roleId、status、sort 或其他 query。沿用姓名單字串搜尋、不拆詞，%／_ 作一般字元；移除公司及舊角色名稱搜尋。

## Response

HTTP 200，data 含 items、total、page、pageSize；items 使用 PersonListItem，包含 active／disabled。依 createTime 降冪、id 升冪，資料與 total 同篩選；超頁回空 items，不自動改頁碼。

驗證錯誤回 400／INVALID_REQUEST；未登入 401、非 admin 403。空列表仍成功，不提供最近登入資料。

[共通約定]: ./common.md
