# 通用 access JWT 授權

**文件狀態：待核准。**

定義 Bearer 驗證骨架，適用 access-auth、requireRole 及受保護人員 API；不提供登入、簽發、換票端點。

## 驗證流程

1. 讀取 Authorization: Bearer access token。
2. 使用 HS256 與 `JWT_SECRET` 驗證簽章。Payload 必須為物件，且 `type` 為 `access`、`userId` 為字串。若 token 含 `exp`，則檢查到期時間。`exp` 目前為選填，是否要求必填及有效期限由新專案接入登入時決定。此流程只接受 access token。
3. token 缺漏／無效／過期或查無帳號，回 401／UNAUTHORIZED。
4. 讀取最新 User；status=disabled 回 403／ACCOUNT_DISABLED，訊息「帳號已停用，請聯絡系統管理員」。
5. 以最新 user.id、roleId 建立 AuthContext，不信任 JWT 角色快取。
6. 授權只接受 `admin`／`user`。帳號角色超出此範圍，或未通過 `requireRole` 的權限檢查，回 `403 FORBIDDEN`。人員 API 僅 `admin` 可用。

JWT_SECRET 缺漏屬啟動設定錯誤，不能跳過驗證。移除 ACCOUNT_UNBOUND、COMPANY_INACTIVE、公司資格、LINE 身分與 refresh 查詢。

## 登入與資料生命週期

- 不新增登入、註冊、登出、換票、建立帳號或首位管理員 API。
- 精簡 Schema 不保存 refresh；新專案另行設計續登、撤銷、初始化與登入方式。
- 未接入登入不代表 API 開放匿名；不提供假的管理員或預設 token。
- 停用／變更角色後，下個請求依最新 DB 判斷，不承諾額外 token 撤銷機制。
- token 不寫入 Log、localStorage、sessionStorage 或持久化 Store。

## 關聯文件

[人員權限]、[使用者模型]、[HTTP Client]、[共用規範]。

[人員權限]: ../orgMaintenance/permissions.md
[使用者模型]: ../../schemas/users.md
[HTTP Client]: ../../../apps/web/docs/setup/http-client.md
[共用規範]: ../../project/conventions.md
