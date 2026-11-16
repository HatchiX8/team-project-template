import jwt from "jsonwebtoken";

import { findAccessUser } from "@/modules/access-auth/access-auth.repository.js";
import { ApplicationError } from "@/shared/application-error.js";
import type { AuthContext } from "@/types/index.js";

export const accessDeniedMessages = {
  ACCOUNT_DISABLED: "帳號已停用，請聯絡系統管理員",
  ACCOUNT_UNBOUND: "帳號尚未綁定公司，請重新綁定",
  COMPANY_INACTIVE: "所屬公司目前無法使用，請聯絡系統管理員",
} as const;

type AccessDeniedCode = keyof typeof accessDeniedMessages;

function verifyAccessToken(token: string): string | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Missing JWT_SECRET");
  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (
      typeof payload === "object" &&
      payload.type === "access" &&
      typeof payload.userId === "string"
    ) {
      return payload.userId;
    }
    return null;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }
}

export async function authorizeAccess(
  token: string | undefined,
): Promise<AuthContext | AccessDeniedCode> {
  const userId = token ? verifyAccessToken(token) : null;
  if (!userId) throw new ApplicationError("unauthorized");

  const user = await findAccessUser(userId);
  if (!user) throw new ApplicationError("unauthorized");
  if (user.status === "disabled") return "ACCOUNT_DISABLED";
  if (user.companyId === null) return "ACCOUNT_UNBOUND";
  if (user.company?.status !== "active") return "COMPANY_INACTIVE";

  return { userId: user.id, roleId: user.roleId };
}
