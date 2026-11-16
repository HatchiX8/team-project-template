import type { NextFunction, Request, Response } from "express";

import {
  accessDeniedMessages,
  authorizeAccess,
} from "@/modules/access-auth/access-auth.service.js";
import { sendFailure } from "@/shared/http-response.js";

export async function requireAuth(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  const token = /^Bearer (\S+)$/iu.exec(request.get("authorization") ?? "")?.[1];
  const result = await authorizeAccess(token);
  if (typeof result === "string") {
    sendFailure(response, 403, result, accessDeniedMessages[result]);
    return;
  }

  response.locals.auth = result;
  next();
}
