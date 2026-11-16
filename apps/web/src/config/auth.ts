/** 回報單列表與詳情：客戶、一般人員、專案負責人、系統管理員（routing.md「第一階段頁面」）。 */
export function canViewReports(roleId: string): boolean {
  return roleId === "user" || roleId === "handler" || roleId === "manager" || roleId === "admin";
}

/** 新增回報單：客戶、系統管理員（routing.md「第一階段頁面」）。 */
export function canCreateReport(roleId: string): boolean {
  return roleId === "user" || roleId === "admin";
}

export function canViewAnalytics(roleId: string): boolean {
  return roleId === "admin" || roleId === "analyst";
}
