# 通用人員管理資料規則

> **文件狀態：草稿。** 2026-11-18 依本聊天已確認的清洗決策修訂，待工程師核准。本文描述清洗後目標；程式、設定與資料庫尚未依本文變更。

規範 [User]、[Role] 與人員更新操作。API 驗證見 [更新人員]。

## 不變條件

- roleId 只接受 admin／user，status 只接受 active／disabled，姓名可重複。
- 移除公司、LINE、內部公司 UUID、綁定憑證、專案／報修交接及 refresh 依賴。
- 同筆姓名、角色、狀態更新全部成功或全部回滾。
- 最後啟用 admin 的檢查及更新必須在同一交易內防止並行歸零；沿用既有交易及鎖定中仍適用的部分，不能先查筆數後無保護寫入。
- 初始化由新專案設計；本模組不自動新增角色或管理員。合法角色主檔缺列沿用 ROLE_NOT_FOUND。
- 只有實際異動才寫 updateId／updateTime，否則回成功；稽核欄位依 [資料庫規範]。
- 不新增外部通知、refresh 撤銷或稽核表寫入。

[User]: ../../schemas/users.md
[Role]: ../../schemas/roles.md
[更新人員]: ../../api-contracts/orgMaintenance/update-user.md
[資料庫規範]: ../../../apps/server/docs/database.md
