import { Router } from "express";

import { requireRole } from "@/middlewares/require-role.js";
import * as controller from "@/modules/errorReports/errorReports.controller.js";

const routes = Router();

/*
 * 可使用的角色依 docs/modules/errorReports/permissions.md：
 * - 客戶：user
 * - 專案接單人、處理／備用、目前承接者：專案成員，只能是 handler 或 admin
 * - 專案負責人：manager（唯讀）
 * - 系統管理者：admin
 * 是否為接單人、目前承接者或回報人，須依回報單資料判斷，由 service 處理。
 */

routes.get(
  "/",
  requireRole("user", "handler", "manager", "admin"),
  controller.list,
);
// /summary 必須註冊在 /:id 之前，避免 summary 被當成回報單 ID。
routes.get(
  "/summary",
  requireRole("handler", "manager", "admin"),
  controller.summary,
);
routes.get(
  "/assignees/:id",
  requireRole("handler", "admin"),
  controller.listAssignees,
);
routes.get(
  "/attachments/:id",
  requireRole("user", "handler", "manager", "admin"),
  controller.downloadAttachment,
);
routes.get(
  "/:id",
  requireRole("user", "handler", "manager", "admin"),
  controller.getById,
);
// 角色檢查須在上傳之前，避免無權限的請求先寫入附件。
routes.post(
  "/",
  requireRole("user", "admin"),
  controller.uploadAttachments,
  controller.create,
);
routes.post("/accept/:id", requireRole("handler", "admin"), controller.accept);
routes.post(
  "/dispatch/:id",
  requireRole("handler", "admin"),
  controller.dispatch,
);
routes.post(
  "/complete/:id",
  requireRole("handler", "admin"),
  controller.complete,
);
routes.post("/reject/:id", requireRole("user"), controller.reject);
// 處理回覆、內部備註與是否繼續追蹤轉原廠共用同一支更新 API。
routes.patch("/:id", requireRole("handler", "admin"), controller.update);
routes.post(
  "/vendor-ticket/:id",
  requireRole("handler", "admin"),
  controller.createVendorTicket,
);
routes.patch(
  "/vendor-ticket/:id",
  requireRole("handler", "admin"),
  controller.updateVendorTicket,
);
routes.delete(
  "/vendor-ticket/:id",
  requireRole("handler", "admin"),
  controller.deleteVendorTicket,
);

export default routes;
