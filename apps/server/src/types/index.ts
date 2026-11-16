/** requireAuth 通過後的操作者；角色取自資料庫，不取自 access JWT。 */
export type AuthContext = { userId: string; roleId: string };

/** 對應 roles 表的 id，新增角色時須同步。 */
export type RoleId = "user" | "handler" | "manager" | "analyst" | "admin";
