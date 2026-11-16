import type { output, ZodType } from "zod";

import { ApplicationError } from "@/shared/application-error.js";

/** 驗證 Controller 提供的原始輸入，回傳 schema 解析結果，不修改 Request。 */
export async function parseRequestData<T extends ZodType>(
  schema: T,
  input: unknown,
): Promise<output<T>> {
  // 支援同步與非同步 schema；執行中的未預期例外不轉成輸入錯誤。
  const result = await schema.safeParseAsync(input);
  if (!result.success) {
    throw new ApplicationError("invalid-input", "請求資料格式錯誤");
  }
  return result.data;
}
