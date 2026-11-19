/** 通用人員管理能力；真正授權仍由 Server 依最新帳號狀態判斷。 */
export function canManageUsers(roleId: string | undefined): boolean {
  return roleId === "admin";
}
