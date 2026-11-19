import { z } from "zod";

export const schema = (value: z.ZodType) =>
  z.toJSONSchema(value, { io: "input" });
export const content = (value: z.ZodType) => ({
  "application/json": { schema: schema(value) },
});
export function paginatedSchema(item: z.ZodType) {
  return z.strictObject({
    items: z.array(item),
    total: z.int().nonnegative(),
    page: z.int().positive(),
    pageSize: z.int().min(1).max(100),
  });
}

export type OpenApiParameter = {
  name: string;
  in: "query" | "path" | "header" | "cookie";
  required: boolean;
  schema: ReturnType<typeof schema>;
};
export type OpenApiOperation = {
  operationId: string;
  responses: Record<string, unknown>;
  security?: { bearerAuth: string[] }[];
  description?: string;
  summary?: string;
  tags?: string[];
  parameters?: OpenApiParameter[];
  requestBody?: { required: boolean; content: ReturnType<typeof content> };
};
const methods = [
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "options",
  "head",
  "trace",
] as const;
export type OpenApiPathItem = Partial<
  Record<(typeof methods)[number], OpenApiOperation>
>;
export type OpenApiPaths = Record<string, OpenApiPathItem>;
export type OpenApiModule = { name: string; paths: OpenApiPaths };

/** 呼叫端明列錯誤及認證，不替所有端點預設 401／403／404。 */
export function operation(
  operationId: string,
  data: z.ZodType,
  errors: Record<string, string[]>,
  authentication: "public" | "bearer",
): OpenApiOperation {
  const responses: Record<string, unknown> = {
    "200": {
      description: "成功",
      content: content(z.strictObject({ success: z.literal(true), data })),
    },
  };
  for (const [status, codes] of Object.entries(errors)) {
    responses[status] = {
      description: codes.join(", "),
      content: content(
        z.strictObject({
          success: z.literal(false),
          error: z.strictObject({ code: z.enum(codes), message: z.string() }),
        }),
      ),
    };
  }
  return {
    operationId,
    ...(authentication === "bearer" ? { security: [{ bearerAuth: [] }] } : {}),
    responses,
  };
}

/** 明確登錄後合併，不掃描目錄；重複操作不能靜默覆蓋。 */
export function mergeOpenApiPaths(
  modules: readonly OpenApiModule[],
): OpenApiPaths {
  const paths: OpenApiPaths = {};
  const operationIds = new Set<string>();
  for (const module of modules) {
    for (const [path, item] of Object.entries(module.paths)) {
      if (!path.startsWith("/"))
        throw new Error("OpenAPI path must start with /: " + module.name);
      const target = (paths[path] ??= {});
      for (const method of methods) {
        const entry = item[method];
        if (!entry) continue;
        if (target[method])
          throw new Error(
            "Duplicate OpenAPI operation: " + method + " " + path,
          );
        if (operationIds.has(entry.operationId)) {
          throw new Error(
            "Duplicate OpenAPI operationId: " + entry.operationId,
          );
        }
        operationIds.add(entry.operationId);
        target[method] = entry;
      }
    }
  }
  return paths;
}
