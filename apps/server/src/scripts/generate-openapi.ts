import { writeFile } from "node:fs/promises";
import { z } from "zod";

import { healthPath, healthResponseSchema } from "@/shared/health.js";
import * as maintenance from "@/shared/org-maintenance-schemas.js";

import * as projects from "@/shared/project-management-schemas.js";
import * as analytics from "@/modules/dataAnalytics/analytics.types.js";

const companyStatus = z.enum(["active", "pending", "disabled"]);
const project = z.object({
  id: projects.projectId,
  name: z.string(),
  code: z.string(),
  companyId: projects.projectId,
  companyName: z.string(),
  companyStatus,
  managerUserId: projects.projectId,
  managerName: z.string(),
  status: projects.projectStatus,
});

function projectOperation(
  path: string,
  id: string,
  data: z.ZodType,
  options: Parameters<typeof operation>[2] = {},
) {
  const result = operation(id, data, {
    errors: ["400", "401", "403", "404", "429", "500"],
    ...options,
  });
  const pathParameters = Array.from(
    path.matchAll(/\{(\w+)\}/g),
    ([, name]) => ({
      name,
      in: "path",
      required: true,
      schema:
        name === "projectId"
          ? { type: "string", format: "uuid" }
          : { type: "string", pattern: "^[0-9]+$" },
    }),
  );
  return {
    ...result,
    tags: ["專案管理"],
    parameters: [...pathParameters, ...(result.parameters ?? [])],
  };
}

const company = z.object({
  id: maintenance.id,
  name: z.string(),
  displayName: z.string(),
  code: z.string(),
  status: z.enum(["pending", "active", "disabled"]),
  isInternal: z.boolean(),
  activeProjectCount: z.int().nonnegative(),
  createTime: z.iso.datetime({ offset: true }),
});
const person = z.object({
  id: maintenance.id,
  name: z.string(),
  roleId: maintenance.role,
  status: maintenance.status,
  company: z.object({ id: maintenance.id, name: z.string() }).nullable(),
  createTime: z.iso.datetime({ offset: true }),
});
const staff = person.extend({
  roleId: z.enum(maintenance.staffRoles),
  lastLoginAt: z.iso.datetime({ offset: true }).nullable(),
  isSelf: z.boolean(),
});
const customer = person.extend({ roleId: z.literal("user") });

function page(item: z.ZodType) {
  return z.object({
    items: z.array(item),
    total: z.int().nonnegative(),
    page: z.int().positive(),
    pageSize: z.int().min(1).max(100),
  });
}

function json(schema: z.ZodType, io: "input" | "output" = "output") {
  return {
    "application/json": {
      schema: z.toJSONSchema(schema, { io, target: "draft-2020-12" }),
    },
  };
}

function queryParameters(shape: Record<string, z.ZodType>) {
  return Object.entries(shape).map(([name, schema]) => ({
    name,
    in: "query",
    required: !schema.safeParse(undefined).success,
    schema: z.toJSONSchema(schema, { io: "input", target: "draft-2020-12" }),
  }));
}

const failure = json(
  z.object({
    success: z.literal(false),
    error: z.object({ code: z.string(), message: z.string() }),
  }),
);

function operation(
  operationId: string,
  data: z.ZodType,
  options: {
    path?: "companyId" | "userId";
    query?: Record<string, z.ZodType>;
    body?: z.ZodType;
    optionalBody?: boolean;
    status?: 200 | 201;
    errors?: string[];
  } = {},
) {
  const {
    path,
    query,
    body,
    optionalBody,
    status = 200,
    errors = [],
  } = options;
  return {
    operationId,
    tags: ["維護"],
    security: [{ bearerAuth: [] }],
    parameters: path
      ? [
          {
            name: path,
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ]
      : query
        ? queryParameters(query)
        : undefined,
    requestBody: body
      ? { required: !optionalBody, content: json(body, "input") }
      : undefined,
    responses: {
      [status]: {
        description: "操作成功",
        content: json(z.object({ success: z.literal(true), data })),
      },
      400: {
        description: ["INVALID_REQUEST", ...errors].join(", "),
        content: failure,
      },
      401: { description: "UNAUTHORIZED", content: failure },
      403: {
        description:
          "FORBIDDEN, ACCOUNT_DISABLED, ACCOUNT_UNBOUND, COMPANY_INACTIVE",
        content: failure,
      },
      ...(path
        ? {
            404: {
              description:
                path === "companyId" ? "COMPANY_NOT_FOUND" : "USER_NOT_FOUND",
              content: failure,
            },
          }
        : {}),
      429: {
        description: "TOO_MANY_REQUESTS（共用限流觸發時）",
        content: failure,
      },
      500: { description: "INTERNAL_SERVER_ERROR", content: failure },
    },
  };
}

const handoverErrors = [
  "LAST_AVAILABLE_ADMIN",
  "USER_IS_PROJECT_MANAGER",
  "USER_IS_PROJECT_MEMBER",
  "USER_HAS_OPEN_REPORT_ASSIGNMENTS",
];

const analyticsOptions = operation(
  "getAnalyticsFilterOptions",
  analytics.filterOptionsResponse,
);
const analyticsSummary = operation(
  "getAnalyticsSummary",
  analytics.summaryResponse,
  {
    query: analytics.summaryQuery.shape,
  },
);
const analyticsExport = operation("exportAnalyticsSummary", z.null(), {
  query: analytics.exportQuery.shape,
});
const analyticsTags = ["統計分析"];
const analyticsProjectNotFound = {
  description: "PROJECT_NOT_FOUND",
  content: failure,
};

const document = {
  openapi: "3.1.0",
  info: {
    title: "replace-me-team-project API",
    version: "0.0.0",
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  paths: {
    "/api/analytics/filter-options": {
      get: { ...analyticsOptions, tags: analyticsTags },
    },
    "/api/analytics/summary": {
      get: {
        ...analyticsSummary,
        tags: analyticsTags,
        description:
          "起訖日同時提供或同時省略。省略時採台北時間本月 1 日至當天。",
        responses: {
          ...analyticsSummary.responses,
          404: analyticsProjectNotFound,
        },
      },
    },
    "/api/analytics/export": {
      get: {
        ...analyticsExport,
        tags: analyticsTags,
        description: "依已套用的篩選條件即時重算並下載 Excel。",
        responses: {
          ...analyticsExport.responses,
          200: {
            description: "Excel 檔案",
            headers: {
              "Content-Disposition": {
                schema: { type: "string" },
                example: 'attachment; filename="analytics.xlsx"',
              },
            },
            content: {
              [analytics.xlsxMimeType]: {
                schema: { type: "string", format: "binary" },
              },
            },
          },
          404: analyticsProjectNotFound,
        },
      },
    },
    "/api/projects": {
      get: projectOperation(
        "/api/projects",
        "listProjects",
        page(project.extend({ memberCount: z.int().nonnegative() })),
        { query: projects.listProjects.shape },
      ),
      post: projectOperation("/api/projects", "createProject", z.null(), {
        body: projects.createProject,
        status: 201,
      }),
    },
    "/api/projects/company-options": {
      get: projectOperation(
        "/api/projects/company-options",
        "listProjectCompanyOptions",
        z.array(
          z.object({
            id: projects.projectId,
            name: z.string(),
            status: companyStatus,
          }),
        ),
      ),
    },
    "/api/projects/assignable-users": {
      get: projectOperation(
        "/api/projects/assignable-users",
        "listProjectAssignableUsers",
        z.array(
          z.object({
            id: projects.projectId,
            name: z.string(),
            roleId: z.string(),
          }),
        ),
        { query: projects.assignableUsers.shape },
      ),
    },
    "/api/projects/report-options": {
      get: projectOperation(
        "/api/projects/report-options",
        "listReportProjectOptions",
        z.array(
          z.object({
            id: projects.projectId,
            code: z.string(),
            name: z.string(),
            companyName: z.string(),
            status: projects.projectStatus,
          }),
        ),
      ),
    },
    "/api/projects/report-options/{projectId}/equipments": {
      get: projectOperation(
        "/api/projects/report-options/{projectId}/equipments",
        "listReportEquipmentOptions",
        z.array(
          z.object({
            id: z.int().positive(),
            code: z.string(),
            name: z.string(),
            type: projects.equipmentType,
          }),
        ),
      ),
    },
    "/api/projects/{projectId}": {
      get: projectOperation(
        "/api/projects/{projectId}",
        "getProject",
        project.extend({
          startDate: z.iso.date(),
          endDate: z.iso.date().nullable(),
          description: z.string().nullable(),
          reportCount: z.int().nonnegative(),
        }),
      ),
      patch: projectOperation(
        "/api/projects/{projectId}",
        "updateProject",
        z.null(),
        { body: projects.updateProject },
      ),
    },
    "/api/projects/{projectId}/company": {
      patch: projectOperation(
        "/api/projects/{projectId}/company",
        "changeProjectCompany",
        z.null(),
        { body: projects.changeCompany },
      ),
    },
    "/api/projects/{projectId}/manager": {
      patch: projectOperation(
        "/api/projects/{projectId}/manager",
        "changeProjectManager",
        z.null(),
        { body: projects.changeManager },
      ),
    },
    "/api/projects/{projectId}/status": {
      patch: projectOperation(
        "/api/projects/{projectId}/status",
        "updateProjectStatus",
        z.null(),
        { body: projects.updateStatus },
      ),
    },
    "/api/projects/{projectId}/members": {
      get: projectOperation(
        "/api/projects/{projectId}/members",
        "listProjectMembers",
        z.array(
          z.object({
            memberId: z.int().positive(),
            userId: projects.projectId,
            name: z.string(),
            type: projects.memberType,
            unresolvedReportCodes: z.array(z.string()),
          }),
        ),
      ),
      post: projectOperation(
        "/api/projects/{projectId}/members",
        "createProjectMember",
        z.null(),
        { body: projects.createMember, status: 201 },
      ),
    },
    "/api/projects/{projectId}/members/{memberId}": {
      patch: projectOperation(
        "/api/projects/{projectId}/members/{memberId}",
        "updateProjectMemberType",
        z.null(),
        { body: projects.changeMember },
      ),
      delete: projectOperation(
        "/api/projects/{projectId}/members/{memberId}",
        "removeProjectMember",
        z.null(),
      ),
    },
    "/api/projects/{projectId}/equipments": {
      get: projectOperation(
        "/api/projects/{projectId}/equipments",
        "listProjectEquipments",
        z.array(
          z.object({
            id: z.int().positive(),
            name: z.string(),
            code: z.string(),
            type: projects.equipmentType,
            referenced: z.boolean(),
          }),
        ),
      ),
      post: projectOperation(
        "/api/projects/{projectId}/equipments",
        "createProjectEquipment",
        z.null(),
        { body: projects.createEquipment, status: 201 },
      ),
    },
    "/api/projects/{projectId}/equipments/{equipmentId}": {
      patch: projectOperation(
        "/api/projects/{projectId}/equipments/{equipmentId}",
        "updateProjectEquipment",
        z.null(),
        { body: projects.editEquipment },
      ),
      delete: projectOperation(
        "/api/projects/{projectId}/equipments/{equipmentId}",
        "deleteProjectEquipment",
        z.null(),
      ),
    },
    "/api/companies": {
      get: operation(
        "listMaintenanceCompanies",
        page(company.extend({ bindingKey: z.string().nullable() })),
        { query: maintenance.listCompanies.shape },
      ),
      post: operation("createMaintenanceCompany", company, {
        body: maintenance.createCompany,
        status: 201,
        errors: ["COMPANY_NAME_CONFLICT", "COMPANY_CODE_CONFLICT"],
      }),
    },
    "/api/companies/{companyId}": {
      patch: operation("updateMaintenanceCompany", z.null(), {
        path: "companyId",
        body: maintenance.updateCompany,
        errors: ["COMPANY_NAME_CONFLICT"],
      }),
    },
    "/api/companies/{companyId}/status": {
      patch: operation("updateMaintenanceCompanyStatus", z.null(), {
        path: "companyId",
        body: maintenance.updateCompanyStatus,
        errors: [
          "INTERNAL_COMPANY_DISABLE_FORBIDDEN",
          "COMPANY_HAS_ACTIVE_PROJECTS",
          "COMPANY_HAS_OPEN_REPORTS",
        ],
      }),
    },
    "/api/users": {
      get: operation("listMaintenanceUsers", page(z.union([customer, staff])), {
        query: maintenance.listUsers.shape,
      }),
    },
    "/api/users/{userId}": {
      patch: operation("updateMaintenanceUser", z.null(), {
        path: "userId",
        body: maintenance.updateUser,
        errors: [
          "USER_COMPANY_UNBOUND",
          "USER_ROLE_COMPANY_MISMATCH",
          "ROLE_NOT_FOUND",
          ...handoverErrors,
        ],
      }),
    },
    "/api/users/{userId}/unbind-company": {
      post: operation("unbindMaintenanceUserCompany", z.null(), {
        path: "userId",
        body: maintenance.empty,
        optionalBody: true,
        errors: ["USER_COMPANY_UNBOUND", ...handoverErrors],
      }),
    },
    [healthPath]: {
      get: {
        operationId: "getHealth",
        responses: {
          "200": {
            description: "Server is healthy",
            content: {
              "application/json": {
                schema: z.toJSONSchema(healthResponseSchema, {
                  target: "draft-2020-12",
                }),
              },
            },
          },
        },
      },
    },
  },
};

const output = new URL("../../../../openapi/openapi.yaml", import.meta.url);
// JSON syntax is valid YAML 1.2 and keeps the output independent of a YAML serializer.
await writeFile(output, JSON.stringify(document, null, 2) + "\n", "utf8");
