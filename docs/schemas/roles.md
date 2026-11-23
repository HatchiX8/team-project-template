# roles

**文件狀態：待核准。**

定義清洗後的 Prisma `Role` 模型。範本的授權與人員管理僅接受 `admin`／`user`，未提供角色主檔管理 API。

## 欄位

| DB 欄位 | Prisma 欄位 | 型別及約束 |
| --- | --- | --- |
| id | id | VARCHAR(30)，主鍵 |
| name | name | VARCHAR(50)，必填、唯一，顯示名稱 |
| create_id | createId | CHAR(36)，必填，不建 FK |
| create_time | createTime | DateTime，預設 now() |
| update_id | updateId | CHAR(36)，可空，不建 FK |
| update_time | updateTime | DateTime，可空，不用 @updatedAt |

`User.roleId` 以外鍵參照 `Role.id`。`roles.id` 是字串主鍵，資料庫未限定其值只能為 `admin` 或 `user`。範本由[授權驗證]與[人員管理]限制可接受的角色值。`admin` 為管理員，`user` 為一般使用者。

本輪移除業務 seed，不自動插入角色或管理員；新專案須在建立帳號／使用角色前自行初始化相應角色列。稽核依 [資料庫規範]。

[資料庫規範]: ../../apps/server/docs/database.md
[授權驗證]: ../modules/access-auth/overview.md
[人員管理]: ../modules/orgMaintenance/data-rules.md
