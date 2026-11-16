// HTTP 模組的公開入口。原始 axios 實例與攔截器註冊函式留在模組內管理。
// 使用方式：import { http, HttpError } from "@/lib/http"。
export { http } from "@/lib/http/client";
export type { HttpRequestConfig } from "@/lib/http/client";
export { configureHttpAuth } from "@/lib/http/auth";
export { HttpError } from "@/lib/http/error";
export type { HttpErrorKind } from "@/lib/http/error";
