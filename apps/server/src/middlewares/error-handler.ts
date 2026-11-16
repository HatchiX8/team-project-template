import type { ErrorRequestHandler, RequestHandler } from "express";

import { ApplicationError } from "@/shared/application-error.js";
import { sendFailure } from "@/shared/http-response.js";

export const apiNotFound: RequestHandler = (_request, response) => {
  sendFailure(response, 404, "NOT_FOUND", "找不到 API");
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  if (error instanceof ApplicationError) {
    switch (error.kind) {
      case "invalid-input":
        sendFailure(response, 400, "INVALID_REQUEST", error.message);
        break;
      case "not-found":
        sendFailure(response, 404, "NOT_FOUND", error.message);
        break;
      case "unauthorized":
        sendFailure(response, 401, "UNAUTHORIZED", error.message);
        break;
      case "forbidden":
        sendFailure(response, 403, "FORBIDDEN", error.message);
        break;
      case "too-many-requests":
        sendFailure(response, 429, "TOO_MANY_REQUESTS", error.message);
        break;
    }
    return;
  }
  // express.json() 的無效 JSON 與過大內容不應被誤報成 Server 錯誤。
  if (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    (error.type === "entity.parse.failed" || error.type === "entity.too.large")
  ) {
    sendFailure(response, 400, "INVALID_REQUEST", "請求資料格式錯誤或內容過大");
    return;
  }
  // 未預期例外不把原始訊息、stack 或內部設定回傳給前端。
  sendFailure(
    response,
    500,
    "INTERNAL_SERVER_ERROR",
    "系統發生錯誤，請稍後再試",
  );
};
