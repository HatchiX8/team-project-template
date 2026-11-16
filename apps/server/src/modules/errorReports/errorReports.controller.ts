import { createReadStream } from "node:fs";
import { pipeline } from "node:stream/promises";

import type { NextFunction, Request, Response } from "express";
import multer from "multer";

import { createModuleUpload } from "@/middlewares/multer/index.js";
import * as service from "@/modules/errorReports/errorReports.service.js";
import {
  attachmentIdParamsSchema,
  completeBodySchema,
  createReportBodySchema,
  createVendorTicketBodySchema,
  dispatchBodySchema,
  ErrorReportsError,
  listQuerySchema,
  rejectBodySchema,
  reportIdParamsSchema,
  summaryQuerySchema,
  updateReportBodySchema,
  updateVendorTicketBodySchema,
} from "@/modules/errorReports/errorReports.types.js";
import type { UploadedFile } from "@/modules/errorReports/errorReports.types.js";
import { ApplicationError } from "@/shared/application-error.js";
import { sendFailure, sendSuccess } from "@/shared/http-response.js";
import { parsePagination } from "@/shared/pagination.js";
import { parseRequestData } from "@/shared/request-validation.js";

const upload = createModuleUpload(service.ATTACHMENT_MODULE_DIR, {
  maxFileSize: service.ATTACHMENT_MAX_SIZE_BYTES,
  multerOptions: {
    // 中文檔名未標示編碼時以 UTF-8 解讀。
    defParamCharset: "utf8",
    limits: { files: service.ATTACHMENT_MAX_COUNT },
    fileFilter(_request, file, callback) {
      if (service.isAllowedAttachment(file.originalname)) {
        callback(null, true);
        return;
      }
      callback(new ErrorReportsError("ATTACHMENT_TYPE_NOT_ALLOWED"));
    },
  },
}).array("files");

function handleError(error: unknown, response: Response, next: NextFunction) {
  if (error instanceof ErrorReportsError) {
    sendFailure(response, error.status, error.code, error.message);
    return;
  }
  next(error);
}

async function getReportId(request: Request): Promise<string> {
  const { id } = await parseRequestData(reportIdParamsSchema, request.params);
  return id;
}

function getUploadedFiles(request: Request): UploadedFile[] {
  const files = Array.isArray(request.files) ? request.files : [];
  return files.map((file) => ({
    originalName: file.originalname,
    storedName: file.filename,
    absolutePath: file.path,
    sizeBytes: file.size,
  }));
}

/** multer 的限制錯誤轉成 API Contract 的錯誤碼；已寫入的檔案由 multer 清除。 */
function toUploadError(error: unknown): unknown {
  if (!(error instanceof multer.MulterError)) return error;
  switch (error.code) {
    case "LIMIT_FILE_SIZE":
      return new ErrorReportsError("ATTACHMENT_TOO_LARGE");
    case "LIMIT_FILE_COUNT":
      return new ErrorReportsError("ATTACHMENT_LIMIT_EXCEEDED");
    default:
      return new ApplicationError("invalid-input", "請求資料格式錯誤");
  }
}

/** RFC 5987：ASCII 後備檔名加上 UTF-8 編碼的 filename*。 */
function contentDisposition(originalName: string): string {
  const fallback = originalName.replace(/[^\x20-\x7e]|["\\]/gu, "_");
  const encoded = encodeURIComponent(originalName).replace(
    /['()*]/gu,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

// ---------------------------------------------------------------------------
// 查詢
// ---------------------------------------------------------------------------

export async function list(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const query = await parseRequestData(listQuerySchema, request.query);
    const pagination = await parsePagination(request.query);
    const result = await service.listReports(
      response.locals.auth,
      query,
      pagination,
    );
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

export async function summary(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    await parseRequestData(summaryQuerySchema, request.query);
    const result = await service.getSummary(response.locals.auth);
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

export async function getById(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const result = await service.getReport(response.locals.auth, id);
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

export async function listAssignees(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const result = await service.listAssignees(response.locals.auth, id);
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

// ---------------------------------------------------------------------------
// 建立回報單
// ---------------------------------------------------------------------------

/** 先確認角色再接收附件，避免無權限者的檔案寫入磁碟。 */
export function uploadAttachments(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    service.assertCanCreateReport(response.locals.auth);
  } catch (error) {
    handleError(error, response, next);
    return;
  }
  upload(request, response, (error: unknown) => {
    if (error) {
      handleError(toUploadError(error), response, next);
      return;
    }
    next();
  });
}

export async function create(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  const files = getUploadedFiles(request);
  try {
    // 檢驗參數的邏輯
    let body;
    try {
      body = await parseRequestData(createReportBodySchema, request.body);
    } catch (error) {
      await service.discardUploadedFiles(files);
      throw error;
    }
    const result = await service.createReport(
      response.locals.auth,
      body,
      files,
    );
    sendSuccess(response, result, 201);
  } catch (error) {
    handleError(error, response, next);
  }
}

// ---------------------------------------------------------------------------
// 狀態轉換與更新
// ---------------------------------------------------------------------------

export async function accept(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const result = await service.acceptReport(response.locals.auth, id);
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

export async function dispatch(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const body = await parseRequestData(dispatchBodySchema, request.body);
    const result = await service.dispatchReport(response.locals.auth, id, body);
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

export async function update(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const body = await parseRequestData(updateReportBodySchema, request.body);
    const result = await service.updateReport(response.locals.auth, id, body);
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

export async function complete(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const body = await parseRequestData(completeBodySchema, request.body);
    const result = await service.completeReport(response.locals.auth, id, body);
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

export async function reject(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const body = await parseRequestData(rejectBodySchema, request.body);
    const result = await service.rejectReport(response.locals.auth, id, body);
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

// ---------------------------------------------------------------------------
// 附件下載
// ---------------------------------------------------------------------------

export async function downloadAttachment(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const { id } = await parseRequestData(
      attachmentIdParamsSchema,
      request.params,
    );
    const file = await service.getAttachmentDownload(response.locals.auth, id);
    response.status(200);
    response.setHeader("Content-Type", file.mimeType);
    response.setHeader("Content-Length", String(file.sizeBytes));
    response.setHeader(
      "Content-Disposition",
      contentDisposition(file.originalName),
    );
    response.setHeader("X-Content-Type-Options", "nosniff");
    await pipeline(createReadStream(file.absolutePath), response);
  } catch (error) {
    handleError(error, response, next);
  }
}

// ---------------------------------------------------------------------------
// 轉原廠工單
// ---------------------------------------------------------------------------

export async function createVendorTicket(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const body = await parseRequestData(
      createVendorTicketBodySchema,
      request.body,
    );
    const result = await service.createVendorTicket(
      response.locals.auth,
      id,
      body,
    );
    sendSuccess(response, result, 201);
  } catch (error) {
    handleError(error, response, next);
  }
}

export async function updateVendorTicket(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const body = await parseRequestData(
      updateVendorTicketBodySchema,
      request.body,
    );
    const result = await service.updateVendorTicket(
      response.locals.auth,
      id,
      body,
    );
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}

export async function deleteVendorTicket(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    // 檢驗參數的邏輯
    const id = await getReportId(request);
    const result = await service.deleteVendorTicket(response.locals.auth, id);
    sendSuccess(response, result);
  } catch (error) {
    handleError(error, response, next);
  }
}
