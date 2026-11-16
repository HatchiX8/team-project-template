import { performance } from "node:perf_hooks";

import type { RequestHandler } from "express";

// 僅供開發終端觀察；不寫入檔案，也不讀取 headers、query 或 body。
export const developmentRequestLogger: RequestHandler = (
  request,
  response,
  next,
) => {
  if (process.env.NODE_ENV !== "development") {
    next();
    return;
  }

  const startedAt = performance.now();

  response.once("finish", () => {
    // route.path 是註冊的樣板，不是帶有動態參數或 query 的請求網址。
    // 未匹配路由或在解析 body 時失敗時，不回退輸出原始網址。
    const route: unknown = request.route;
    const path =
      typeof route === "object" &&
      route !== null &&
      "path" in route &&
      typeof route.path === "string"
        ? `${request.baseUrl}${route.path}`
        : "[unmatched]";

    const durationMs = Math.round(performance.now() - startedAt);
    console.info(
      `${request.method} ${path} ${response.statusCode} ${durationMs}ms`,
    );
  });

  next();
};
