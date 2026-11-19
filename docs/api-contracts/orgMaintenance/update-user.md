# 更新通用人員

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

定義 PATCH /api/users/:userId，僅 admin；共用認證及回應依 [共通約定]。

## Request

| 位置／欄位 | 限制 |
| --- | --- |
| path userId | 必填，合法 UUID |
| body name | 可省略；字串、trim 後 1～100 Unicode 碼點，允許同名 |
| body roleId | 可省略；admin／user，且角色主檔存在 |
| body status | 可省略；active／disabled |

不接受 query。body 必須為物件且至少有一個可編輯欄位，不接受 null、未知欄位、id、companyId、lineUserId、type 或稽核欄位；省略表示保留。

## 流程及保護

1. 認證／授權、請求、目標存在性、角色有效性依序核對；查無目標回 USER_NOT_FOUND，合法角色但主檔缺列回 ROLE_NOT_FOUND。
2. 合併本次欄位與當下資料；實際停用／降級 admin 時，同一交易維持至少一位 roleId=admin、status=active 的帳號，失敗回 LAST_AVAILABLE_ADMIN。
3. 檢查與全部欄位更新須原子完成，防止並行使 admin 歸零；無公司或交接前提，不呼叫 LINE、不撤銷 refresh。
4. 有異動才寫 updateId／updateTime；無異動回成功，不重寫稽核。
5. admin 可操作自己；下個請求依最新資料處理，不保證本人停用／降級後可重取列表。

成功回 HTTP 200，外層 success:true、data:null。Web 重取列表失敗獨立提示，不重送異動；更新失敗保留表單。

[共通約定]: ./common.md
