import { Router } from "express";

import { requireRole } from "@/middlewares/require-role.js";
import * as controller from "@/modules/dataAnalytics/analytics.controller.js";

const routes = Router();
routes.use(requireRole("admin", "analyst"));
routes.get("/filter-options", controller.getFilterOptions);
routes.get("/summary", controller.getSummary);
routes.get("/export", controller.exportSummary);

export default routes;
