import type { TemplateItem } from "@/features/module-template/api/types";

/** 本機示例資料；接入真實 API 時在此改用共用 http，不影響呈現元件。 */
export function listTemplateItems(): Promise<readonly TemplateItem[]> {
  return Promise.resolve([
    { id: "example-1", labelKey: "first" },
    { id: "example-2", labelKey: "second" },
  ]);
}
