import type { Response } from "express";

export function sendSuccess<T>(
  response: Response,
  data: T,
  status: 200 | 201 = 200,
): void {
  response.status(status).json({ success: true, data: data ?? null });
}

export function sendFailure(
  response: Response,
  status: 400 | 401 | 403 | 404 | 429 | 500,
  code: string,
  message: string,
): void {
  response.status(status).json({ success: false, error: { code, message } });
}
