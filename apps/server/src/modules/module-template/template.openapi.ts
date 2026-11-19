import { z } from "zod";
import { operation, type OpenApiModule } from "@/shared/openapi.js";
import type { TemplateItem } from "@/modules/module-template/template.types.js";

const item = z.strictObject({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  createdAt: z.string(),
}) satisfies z.ZodType<TemplateItem>;

/**
 * 可複製的描述範例，只示範既有列表，不是完整 CRUD 契約。
 * 未登錄於產生器；採用前先確認 API Contract，再修改名稱、路徑、schema、錯誤與認證。
 */
export const templateOpenApi = {
  name: "module-template",
  paths: {
    "/api/templates": {
      get: {
        ...operation(
          "listTemplateItems",
          z.array(item),
          {
            "500": ["INTERNAL_SERVER_ERROR"],
          },
          "public",
        ),
        summary: "範例：取得記憶體中的項目",
      },
    },
  },
} satisfies OpenApiModule;
