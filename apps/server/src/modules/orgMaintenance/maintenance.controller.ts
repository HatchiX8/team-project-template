import type { RequestHandler } from "express";
import * as schema from "@/modules/orgMaintenance/maintenance.schemas.js";
import * as service from "@/modules/orgMaintenance/maintenance.service.js";
import { sendFailure, sendSuccess } from "@/shared/http-response.js";
import { parsePagination } from "@/shared/pagination.js";
import { parseRequestData } from "@/shared/request-validation.js";

export const listUsers: RequestHandler = async (request, response, next) => {
  try {
    await parseRequestData(schema.absent, request.body);
    const query = await parseRequestData(schema.listUsers, request.query);
    response.set("Cache-Control", "no-store");
    sendSuccess(
      response,
      await service.listUsers(
        query.keyword,
        await parsePagination(query),
        response.locals.auth.userId,
      ),
    );
  } catch (error) {
    next(error);
  }
};
export const updateUser: RequestHandler = async (request, response, next) => {
  try {
    await parseRequestData(schema.empty, request.query);
    const id = await parseRequestData(schema.id, request.params.userId);
    const input = await parseRequestData(schema.updateUser, request.body);
    await service.changeUser(id, input, response.locals.auth.userId);
    sendSuccess(response, null);
  } catch (error) {
    if (error instanceof service.MaintenanceError) {
      sendFailure(response, error.status, error.code, error.message);
      return;
    }
    next(error);
  }
};
