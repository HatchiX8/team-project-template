type ErrorTranslator = {
  (key: string): string;
  has(key: string): boolean;
};

// 傳入 useTranslations("error") 或 await getTranslations("error")。
// 不使用 API message 作為顯示備援，也不在 HTTP Client 內綁定語系。
export function getErrorMessage(
  t: ErrorTranslator,
  code?: string | null,
): string {
  // API code 依規範為大寫英文與底線，避免被當作巢狀語系路徑。
  const key = code && /^[A-Z_]+$/u.test(code) && t.has(code) ? code : "UNKNOWN";

  return t(key);
}
