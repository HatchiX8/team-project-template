import type { RequestHandler, Response } from "express";

import * as schema from "@/shared/org-maintenance-schemas.js";
import * as service from "@/modules/orgMaintenance/maintenance.service.js";
import { sendFailure, sendSuccess } from "@/shared/http-response.js";
import { parsePagination } from "@/shared/pagination.js";
import { parseRequestData } from "@/shared/request-validation.js";

function actor(response: Response): string {
  const auth: unknown = response.locals.auth;
  if (
    !auth ||
    typeof auth !== "object" ||
    !("userId" in auth) ||
    typeof auth.userId !== "string"
  ) {
    throw new Error("Missing maintenance auth context");
  }
  return auth.userId;
}

function endpoint(handler: RequestHandler): RequestHandler {
  return async (request, response, next) => {
    try {
      await handler(request, response, next);
    } catch (error) {
      if (error instanceof service.MaintenanceError) {
        sendFailure(response, error.status, error.code, error.message);
        return;
      }
      next(error);
    }
  };
}

export function createMaintenanceController(
  unlinkRichMenu: (lineUserId: string) => Promise<void>,
) {
  return {
    listCompanies: endpoint(async (request, response) => {
      await parseRequestData(schema.absent, request.body);
      const query = await parseRequestData(schema.listCompanies, request.query);
      response.set("Cache-Control", "no-store");
      sendSuccess(
        response,
        await service.listCompanies(
          query.keyword,
          await parsePagination(query),
        ),
      );
    }),
    createCompany: endpoint(async (request, response) => {
      await parseRequestData(schema.empty, request.query);
      const input = await parseRequestData(schema.createCompany, request.body);
      sendSuccess(
        response,
        await service.createCompany(input, actor(response)),
        201,
      );
    }),
    updateCompany: endpoint(async (request, response) => {
      await parseRequestData(schema.empty, request.query);
      const id = await parseRequestData(schema.id, request.params.companyId);
      const input = await parseRequestData(schema.updateCompany, request.body);
      await service.updateCompany(id, input, actor(response));
      sendSuccess(response, null);
    }),
    updateCompanyStatus: endpoint(async (request, response) => {
      await parseRequestData(schema.empty, request.query);
      const id = await parseRequestData(schema.id, request.params.companyId);
      const input = await parseRequestData(
        schema.updateCompanyStatus,
        request.body,
      );
      await service.updateCompanyStatus(id, input.status, actor(response));
      sendSuccess(response, null);
    }),
    listUsers: endpoint(async (request, response) => {
      await parseRequestData(schema.absent, request.body);
      const query = await parseRequestData(schema.listUsers, request.query);
      sendSuccess(
        response,
        await service.listUsers(
          query.type,
          query.keyword,
          await parsePagination(query),
          actor(response),
        ),
      );
    }),
    updateUser: endpoint(async (request, response) => {
      await parseRequestData(schema.empty, request.query);
      const id = await parseRequestData(schema.id, request.params.userId);
      const data = await parseRequestData(schema.updateUser, request.body);
      const lineUserId = await service.changeUser(
        id,
        { kind: "edit", data },
        actor(response),
      );
      if (lineUserId) await unlinkRichMenu(lineUserId);
      sendSuccess(response, null);
    }),
    unbindUser: endpoint(async (request, response) => {
      await parseRequestData(schema.empty, request.query);
      await parseRequestData(schema.empty.optional(), request.body);
      const id = await parseRequestData(schema.id, request.params.userId);
      const lineUserId = await service.changeUser(
        id,
        { kind: "unbind" },
        actor(response),
      );
      if (lineUserId) await unlinkRichMenu(lineUserId);
      sendSuccess(response, null);
    }),
  };
}
