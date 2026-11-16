import cors from "cors";
import express from "express";

import {
  accessRecordsRoutes,
  analyticsRoutes,
  requireAuth,
  templateRoutes,
  errorReportsRoutes,
  requireRole,
} from "@/modules/index.js";
import { unlinkRichMenu } from "@/infrastructure/line/messaging.js";
import { createMaintenanceRoutes } from "@/modules/orgMaintenance/maintenance.route.js";
import projectRoutes from "@/modules/projectManagement/project.route.js";
import { apiNotFound, errorHandler } from "@/middlewares/error-handler.js";
import { developmentRequestLogger } from "@/middlewares/development-request-logger.js";
import { healthPath, healthResponse } from "@/shared/health.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  // 請求一律經一層反向代理（正式 Nginx、開發 Next.js），request.ip 才是實際來源。
  app.set("trust proxy", 1);
  app.use(developmentRequestLogger);
  app.use(cors());
  app.use(express.json());

  app.get(healthPath, (_request, response) => {
    response.status(200).json(healthResponse);
  });

  app.use("/api/templates", templateRoutes);
  app.use("/api/access-records", requireAuth, accessRecordsRoutes);
  app.use("/api/error-reports", requireAuth, errorReportsRoutes);
  app.use("/api/analytics", requireAuth, analyticsRoutes);
  const maintenance = createMaintenanceRoutes(unlinkRichMenu);
  app.use(
    "/api/companies",
    requireAuth,
    requireRole("manager", "admin"),
    maintenance.companies,
  );
  app.use("/api/users", requireAuth, requireRole("admin"), maintenance.users);
  // 各端點開放角色不同，角色限制由 projectRoutes 內部套用。
  app.use("/api/projects", requireAuth, projectRoutes);
  app.use("/api", apiNotFound);
  app.use(errorHandler);

  return app;
}
