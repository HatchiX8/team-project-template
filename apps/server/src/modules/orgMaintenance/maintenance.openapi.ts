import { z } from "zod";
import * as maintenance from "@/modules/orgMaintenance/maintenance.schemas.js";
import {
  content,
  operation,
  paginatedSchema,
  schema,
  type OpenApiModule,
} from "@/shared/openapi.js";

const person = z.strictObject({
  id: maintenance.id,
  name: z.string(),
  roleId: maintenance.role,
  status: maintenance.status,
  createTime: z.iso.datetime({ offset: true }),
  isSelf: z.boolean(),
});

const page = paginatedSchema(person);
const errors = {
  "400": ["INVALID_REQUEST"],
  "401": ["UNAUTHORIZED"],
  "403": ["FORBIDDEN", "ACCOUNT_DISABLED"],
  "500": ["INTERNAL_SERVER_ERROR"],
};

/** 描述依核准 Contract；只引用 schema／共用工具，不載入 service 或資料庫。 */
export const maintenanceOpenApi = {
  name: "orgMaintenance",
  paths: {
    "/api/users": {
      get: {
        ...operation("listUsers", page, errors, "bearer"),
        description:
          "僅 admin。只接受 keyword、page、pageSize，不接受 body 或未知 query。",
        parameters: Object.entries(maintenance.listUsers.shape).map(
          ([name, value]) => ({
            name,
            in: "query",
            required: false,
            schema: schema(value.unwrap()),
          }),
        ),
      },
    },
    "/api/users/{userId}": {
      patch: {
        ...operation(
          "updateUser",
          z.null(),
          {
            ...errors,
            "400": [
              "INVALID_REQUEST",
              "ROLE_NOT_FOUND",
              "LAST_AVAILABLE_ADMIN",
            ],
            "404": ["USER_NOT_FOUND"],
          },
          "bearer",
        ),
        description:
          "僅 admin。至少提供一個可編輯欄位；保護最後啟用管理員，不接受 query。",
        parameters: [
          {
            name: "userId",
            in: "path",
            required: true,
            schema: schema(maintenance.id),
          },
        ],
        requestBody: {
          required: true,
          content: content(maintenance.updateUser),
        },
      },
    },
  },
} satisfies OpenApiModule;
