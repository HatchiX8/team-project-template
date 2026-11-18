# users

> **文件狀態：草稿。** 2026-11-18 依本聊天已確認的清洗決策修訂，待工程師核准。本文描述清洗後目標；程式、設定與資料庫尚未依本文變更。

定義清洗後 Prisma User，預定位置 apps/server/prisma/models/users.prisma。供通用授權與人員管理使用，尚未修改實際 model 或資料表。

## 欄位

| DB 欄位 | Prisma 欄位 | 型別及約束 |
| --- | --- | --- |
| id | id | CHAR(36)，必填，主鍵，應用層 UUID |
| name | name | VARCHAR(100)，必填，可同名 |
| status | status | UserStatus：active／disabled，預設 active |
| role_id | roleId | VARCHAR(30)，必填，FK 至 roles.id，只接受 admin／user |
| create_id | createId | CHAR(36)，必填，不建 FK |
| create_time | createTime | DateTime，預設 now() |
| update_id | updateId | CHAR(36)，可空，不建 FK |
| update_time | updateTime | DateTime，可空，不用 @updatedAt |

保留 roleId 索引，角色 FK 沿用 ON DELETE RESTRICT、ON UPDATE CASCADE。稽核及時間依 [資料庫規範]。

移除 line_user_id／唯一約束、company_id／FK／索引，以及專案、報修、登入紀錄、refresh 等關聯；保留 User 至 [Role] 的多對一。

## 初始化與邊界

不新增 email、密碼或外部提供者欄位；新專案另設登入與建立帳號方式。本輪無帳號建立 API、seed 或初始 Migration，不操作既有庫。

[Role]: ./roles.md
[資料庫規範]: ../../apps/server/docs/database.md
