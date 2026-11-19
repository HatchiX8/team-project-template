import type { NextFunction, Request, Response } from "express";

import * as service from "@/modules/module-template/template.service.js";
import {
  isCreateTemplateBody,
  isUpdateTemplateBody,
} from "@/modules/module-template/template.types.js";
import { ApplicationError } from "@/shared/application-error.js";
import { sendSuccess } from "@/shared/http-response.js";

function requireId(request: Request): string {
  const { id } = request.params;
  if (typeof id !== "string") {
    throw new ApplicationError("invalid-input", "資料識別碼格式錯誤");
  }
  return id;
}

export async function list(
  _request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const result = await service.listItems();
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function getById(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const result = await service.getItem(requireId(request));
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function create(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const body: unknown = request.body;
    if (!isCreateTemplateBody(body)) {
      throw new ApplicationError("invalid-input", "請求資料格式錯誤");
    }
    const result = await service.createItem(body);
    sendSuccess(response, result, 201);
  } catch (error) {
    next(error);
  }
}

export async function update(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const body: unknown = request.body;
    if (!isUpdateTemplateBody(body)) {
      throw new ApplicationError("invalid-input", "請求資料格式錯誤");
    }
    const result = await service.updateItem(requireId(request), body);
    sendSuccess(response, result);
  } catch (error) {
    next(error);
  }
}

export async function remove(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    await service.deleteItem(requireId(request));
    sendSuccess(response, null);
  } catch (error) {
    next(error);
  }
}
