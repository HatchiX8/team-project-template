import { Router } from "express";

import * as controller from "@/modules/accessRecords/accessRecords.controller.js";
import { requireRole } from "@/middlewares/require-role.js";

const routes = Router();

// 僅系統管理員可查稽核紀錄；requireAuth 由 app.ts 掛載。
routes.get("/login-records", requireRole("admin"), controller.listLoginRecords);
routes.get(
  "/api-request-records",
  requireRole("admin"),
  controller.listApiRequestRecords,
);

export default routes;
