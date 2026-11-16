import type { Request, RequestHandler, Response } from "express";

import {
  ProjectError,
  type Actor,
  type ReportOptionActor,
} from "@/modules/projectManagement/project.types.js";
import * as service from "@/modules/projectManagement/project.service.js";
import { ApplicationError } from "@/shared/application-error.js";
import { sendFailure, sendSuccess } from "@/shared/http-response.js";
import { parsePagination } from "@/shared/pagination.js";
import * as schema from "@/shared/project-management-schemas.js";
import { parseRequestData } from "@/shared/request-validation.js";

function actor(response: Response): Actor {
  const auth: unknown = response.locals.auth;
  if (
    auth &&
    typeof auth === "object" &&
    "roleId" in auth &&
    (auth.roleId === "admin" || auth.roleId === "manager") &&
    "userId" in auth &&
    typeof auth.userId === "string"
  )
    return { userId: auth.userId, roleId: auth.roleId };
  throw new ApplicationError("forbidden");
}

export const listProjects: RequestHandler = async (request, response) => {
  await parseRequestData(schema.noBody, request.body);
  const query = await parseRequestData(schema.listProjects, request.query);
  const data = await service.listProjects(
    actor(response),
    query,
    await parsePagination(query),
  );
  sendSuccess(response, data);
};

export const listCompanyOptions: RequestHandler = async (request, response) => {
  await parseRequestData(schema.noBody, request.body);
  await parseRequestData(schema.noQuery, request.query);
  sendSuccess(response, await service.listCompanyOptions());
};

export const listAssignableUsers: RequestHandler = async (
  request,
  response,
) => {
  await parseRequestData(schema.noBody, request.body);
  const { type } = await parseRequestData(
    schema.assignableUsers,
    request.query,
  );
  sendSuccess(response, await service.listAssignableUsers(type));
};

export const getProject = readProject(service.getProject);
export const listMembers = readProject(service.listMembers);
export const listEquipments = readProject(service.listEquipments);

function readProject<T>(
  read: (id: string, current: Actor) => Promise<T | null>,
) {
  return async (request: Request, response: Response) => {
    await parseRequestData(schema.noBody, request.body);
    await parseRequestData(schema.noQuery, request.query);
    const id = await parseRequestData(
      schema.projectId,
      request.params.projectId,
    );
    const data = await read(id, actor(response));
    if (data === null) {
      sendFailure(response, 404, "PROJECT_NOT_FOUND", "找不到專案");
      return;
    }
    sendSuccess(response, data);
  };
}

function reportOptionActor(response: Response): ReportOptionActor {
  const { userId, roleId } = response.locals.auth;
  if (roleId === "user" || roleId === "admin") return { userId, roleId };
  throw new ApplicationError("forbidden");
}

export const listReportProjectOptions: RequestHandler = async (
  request,
  response,
) => {
  await parseRequestData(schema.noBody, request.body);
  await parseRequestData(schema.noQuery, request.query);
  const data = await service.listReportProjectOptions(
    reportOptionActor(response),
  );
  sendSuccess(response, data);
};

export const listReportEquipmentOptions: RequestHandler = async (
  request,
  response,
) => {
  await parseRequestData(schema.noBody, request.body);
  await parseRequestData(schema.noQuery, request.query);
  const id = await parseRequestData(schema.projectId, request.params.projectId);
  const data = await service.listReportEquipmentOptions(
    id,
    reportOptionActor(response),
  );
  if (data === null) {
    sendFailure(response, 404, "PROJECT_NOT_FOUND", "找不到專案");
    return;
  }
  sendSuccess(response, data);
};

function write(
  handler: (
    request: Request,
    current: ReturnType<typeof actor>,
  ) => Promise<void>,
  status: 200 | 201 = 200,
  adminOnly = false,
) {
  return async (request: Request, response: Response) => {
    try {
      const current = actor(response);
      if (adminOnly && current.roleId !== "admin")
        throw new ApplicationError("forbidden");
      await parseRequestData(schema.noQuery, request.query);
      await handler(request, current);
      sendSuccess(response, null, status);
    } catch (error) {
      if (!(error instanceof ProjectError)) throw error;
      sendFailure(response, error.status, error.code, error.message);
    }
  };
}

const id = (request: Request) =>
  parseRequestData(schema.projectId, request.params.projectId);
const memberId = (request: Request) =>
  parseRequestData(schema.rowId, request.params.memberId);
const equipmentId = (request: Request) =>
  parseRequestData(schema.rowId, request.params.equipmentId);

export const createProject = write(async (request, current) => {
  await service.createProject(
    await parseRequestData(schema.createProject, request.body),
    current,
  );
}, 201);
export const updateProject = write(async (request, current) => {
  await service.changeProject(
    await id(request),
    {
      kind: "edit",
      input: await parseRequestData(schema.updateProject, request.body),
    },
    current,
  );
});
export const changeCompany = write(
  async (request, current) => {
    const input = await parseRequestData(schema.changeCompany, request.body);
    await service.changeProject(
      await id(request),
      { kind: "company", ...input },
      current,
    );
  },
  200,
  true,
);
export const changeManager = write(async (request, current) => {
  const input = await parseRequestData(schema.changeManager, request.body);
  await service.changeProject(
    await id(request),
    { kind: "manager", ...input },
    current,
  );
});
export const updateStatus = write(async (request, current) => {
  const input = await parseRequestData(schema.updateStatus, request.body);
  await service.changeProject(
    await id(request),
    { kind: "status", ...input },
    current,
  );
});
export const createMember = write(async (request, current) => {
  await service.changeProject(
    await id(request),
    {
      kind: "addMember",
      input: await parseRequestData(schema.createMember, request.body),
    },
    current,
  );
}, 201);
export const changeMember = write(async (request, current) => {
  const input = await parseRequestData(schema.changeMember, request.body);
  await service.changeProject(
    await id(request),
    { kind: "changeMember", id: await memberId(request), ...input },
    current,
  );
});
export const removeMember = write(async (request, current) => {
  await parseRequestData(schema.noBody, request.body);
  await service.changeProject(
    await id(request),
    { kind: "removeMember", id: await memberId(request) },
    current,
  );
});
export const createEquipment = write(async (request, current) => {
  await service.changeProject(
    await id(request),
    {
      kind: "addEquipment",
      input: await parseRequestData(schema.createEquipment, request.body),
    },
    current,
  );
}, 201);
export const updateEquipment = write(async (request, current) => {
  await service.changeProject(
    await id(request),
    {
      kind: "editEquipment",
      id: await equipmentId(request),
      input: await parseRequestData(schema.editEquipment, request.body),
    },
    current,
  );
});
export const removeEquipment = write(async (request, current) => {
  await parseRequestData(schema.noBody, request.body);
  await service.changeProject(
    await id(request),
    { kind: "removeEquipment", id: await equipmentId(request) },
    current,
  );
});
