import type { $ZodErrorMap } from "zod/v4/core";

type ValidationTranslator = (
  key: string,
  values?: Record<string, string | number>,
) => string;

/**
 * 傳入 validation namespace 的 next-intl translator，產生原生 per-parse error map。
 * 不呼叫 z.config，不共用可變的語系設定，也不包裝 parse 或錯誤樹。
 */
export function createValidationErrorMap(
  t: ValidationTranslator,
): $ZodErrorMap {
  return (issue) => {
    switch (issue.code) {
      case "invalid_type":
        return t(issue.input === undefined ? "required" : "invalidType");
      case "invalid_format":
        return t("invalidFormat");
      case "too_small": {
        const values = { limit: String(issue.minimum) };
        if (issue.origin === "string") {
          return t(issue.exact ? "stringLength" : "stringMinimum", values);
        }
        if (["number", "int", "bigint"].includes(issue.origin)) {
          return t(
            issue.inclusive === false ? "numberGreaterThan" : "numberMinimum",
            values,
          );
        }
        return t("unknown");
      }
      case "too_big": {
        const values = { limit: String(issue.maximum) };
        if (issue.origin === "string") {
          return t(issue.exact ? "stringLength" : "stringMaximum", values);
        }
        if (["number", "int", "bigint"].includes(issue.origin)) {
          return t(
            issue.inclusive === false ? "numberLessThan" : "numberMaximum",
            values,
          );
        }
        return t("unknown");
      }
      default:
        // 尚未專門對照的 issue 仍提供中文訊息，不改動 code、path 或原始錯誤結構。
        return t("unknown");
    }
  };
}
