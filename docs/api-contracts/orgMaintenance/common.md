# 人員 API 共通約定

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

適用 GET /api/users 與 PATCH /api/users/:userId。外層、日期及分頁沿用 [共用規範]。

## 認證與驗證

依 [授權規格] 驗證 Bearer JWT 與 admin。未知欄位整筆拒絕，query／body 限端點列明欄位；UUID、enum 不自動 trim 或強制轉型。姓名 trim 後以 Unicode 碼點計數，文字不得為陣列、物件、數字或 null。

## PersonListItem

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| id | string | UUID |
| name | string | 原始姓名 |
| roleId | string | admin／user |
| status | string | active／disabled |
| createTime | string | 含時區 ISO 8601 |
| isSelf | boolean | id 是否為操作者 |

全部必有。移除 company、lastLoginAt、LINE ID、token 與完整 model 投影。更新成功回 200、data:null。

## 錯誤

| HTTP | code | message |
| --- | --- | --- |
| 400 | INVALID_REQUEST | 請求資料格式錯誤 |
| 401 | UNAUTHORIZED | 請先登入或重新登入 |
| 403 | FORBIDDEN | 您沒有執行此操作的權限 |
| 403 | ACCOUNT_DISABLED | 帳號已停用，請聯絡系統管理員 |
| 404 | USER_NOT_FOUND | 找不到人員 |
| 400 | ROLE_NOT_FOUND | 指定的角色不存在 |
| 400 | LAST_AVAILABLE_ADMIN | 操作後必須保留至少一位可用系統管理員 |
| 500 | INTERNAL_SERVER_ERROR | 系統發生錯誤，請稍後再試 |

每次只回一組 code／message，不回 SQL、Prisma 或 Zod 原始錯誤。移除公司、交接及綁定錯誤；保留共用 429 格式不代表新增限流。

[共用規範]: ../../project/conventions.md
[授權規格]: ../../modules/access-auth/overview.md
