# roles

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

定義清洗後 Prisma Role，沿用 apps/server/prisma/models/roles.prisma，只保留 admin／user，不提供角色管理 API。

## 欄位

| DB 欄位 | Prisma 欄位 | 型別及約束 |
| --- | --- | --- |
| id | id | VARCHAR(30)，主鍵，admin／user |
| name | name | VARCHAR(50)，必填、唯一，顯示名稱 |
| create_id | createId | CHAR(36)，必填，不建 FK |
| create_time | createTime | DateTime，預設 now() |
| update_id | updateId | CHAR(36)，可空，不建 FK |
| update_time | updateTime | DateTime，可空，不用 @updatedAt |

User.roleId 參照 Role.id；移除售服角色與專案身分參照。admin 為管理員，user 為一般使用者，不再代表外部客戶。

本輪移除業務 seed，不自動插入角色或管理員；新專案須在建立帳號／使用角色前自行初始化相應角色列。稽核依 [資料庫規範]。

[資料庫規範]: ../../apps/server/docs/database.md
