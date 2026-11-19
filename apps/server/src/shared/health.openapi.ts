import { healthPath, healthResponseSchema } from "@/shared/health.js";
import { content, type OpenApiModule } from "@/shared/openapi.js";

/** 健康檢查回應沒有 success／data 外層，維持既有公開契約。 */
export const healthOpenApi = {
  name: "health",
  paths: {
    [healthPath]: {
      get: {
        operationId: "getHealth",
        responses: {
          "200": {
            description: "Server is healthy",
            content: content(healthResponseSchema),
          },
        },
      },
    },
  },
} satisfies OpenApiModule;
