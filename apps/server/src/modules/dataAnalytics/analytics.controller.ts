import type { RequestHandler } from "express";
import { z } from "zod";

import { sendFailure, sendSuccess } from "@/shared/http-response.js";
import { parseRequestData } from "@/shared/request-validation.js";
import * as service from "@/modules/dataAnalytics/analytics.service.js";
import {
  exportQuery,
  summaryQuery,
  xlsxMimeType,
} from "@/modules/dataAnalytics/analytics.types.js";

const noBody = z.undefined();
const noQuery = z.strictObject({});

export const getFilterOptions: RequestHandler = async (request, response) => {
  await parseRequestData(noBody, request.body);
  await parseRequestData(noQuery, request.query);
  const result = await service.getFilterOptions();
  sendSuccess(response, result);
};

export const getSummary: RequestHandler = async (request, response) => {
  await parseRequestData(noBody, request.body);
  const query = await parseRequestData(summaryQuery, request.query);
  const result = await service.getSummary(query);
  if (result === null) {
    sendFailure(response, 404, "PROJECT_NOT_FOUND", "找不到專案");
    return;
  }
  sendSuccess(response, result);
};

export const exportSummary: RequestHandler = async (request, response) => {
  await parseRequestData(noBody, request.body);
  const query = await parseRequestData(exportQuery, request.query);
  const workbook = await service.exportSummary(query);
  if (workbook === null) {
    sendFailure(response, 404, "PROJECT_NOT_FOUND", "找不到專案");
    return;
  }
  response
    .status(200)
    .set("Content-Type", xlsxMimeType)
    .set("Content-Disposition", 'attachment; filename="analytics.xlsx"')
    .send(workbook);
};
