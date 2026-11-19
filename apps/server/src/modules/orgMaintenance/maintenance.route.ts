import { Router } from "express";
import { requireRole } from "@/middlewares/require-role.js";
import * as controller from "@/modules/orgMaintenance/maintenance.controller.js";
const routes = Router();
routes.get("/", requireRole("admin"), controller.listUsers);
routes.patch("/:userId", requireRole("admin"), controller.updateUser);
export default routes;
