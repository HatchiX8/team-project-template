import type { RequestHandler } from "express";

import { ApplicationError } from "@/shared/application-error.js";
import type { AuthContext, RoleId } from "@/types/index.js";

/** 限定可使用此 API 的角色，須掛在 requireAuth 之後；資料範圍仍由各模組 Service 判斷。 */
export function requireRole(
  ...allowedRoles: [RoleId, ...RoleId[]]
): RequestHandler {
  const allowed = new Set<string>(allowedRoles);

  return (_request, response, next) => {
    // 型別宣告為必定存在，但掛載順序錯誤時執行期仍可能沒有，須保留檢查。
    const auth: AuthContext | undefined = response.locals.auth;
    // 沒有操作者代表路由掛載順序有誤；不是登入失效，不回 401 以免前端換票重試。
    if (!auth) {
      next(new Error("requireRole 須掛在 requireAuth 之後"));
      return;
    }
    if (!allowed.has(auth.roleId)) {
      next(new ApplicationError("forbidden"));
      return;
    }
    next();
  };
}
