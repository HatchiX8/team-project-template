/** 身分及角色每次由最新 DB 取得。 */
export type RoleId = "user" | "admin";
export type AuthContext = { userId: string; roleId: RoleId };
