import cors from "cors";
import express from "express";

import {
  requireAuth,
  templateRoutes,
  maintenanceRoutes,
} from "@/modules/index.js";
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
  app.use("/api/users", requireAuth, maintenanceRoutes);
  app.use("/api", apiNotFound);
  app.use(errorHandler);

  return app;
}
