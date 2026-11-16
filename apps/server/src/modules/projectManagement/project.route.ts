import { Router } from "express";

import { requireRole } from "@/middlewares/require-role.js";
import * as controller from "@/modules/projectManagement/project.controller.js";

const routes = Router();

// 建單選單開放 user／admin，須先於下方 admin／manager 的角色限制與 `/:projectId` 註冊。
const allowReportOptions = requireRole("user", "admin");
routes.get(
  "/report-options",
  allowReportOptions,
  controller.listReportProjectOptions,
);
routes.get(
  "/report-options/:projectId/equipments",
  allowReportOptions,
  controller.listReportEquipmentOptions,
);

routes.use(requireRole("admin", "manager"));
routes.get("/", controller.listProjects);
routes.get("/company-options", controller.listCompanyOptions);
routes.get("/assignable-users", controller.listAssignableUsers);
routes.get("/:projectId", controller.getProject);
routes.get("/:projectId/members", controller.listMembers);
routes.get("/:projectId/equipments", controller.listEquipments);
routes.post("/", controller.createProject);
routes.patch("/:projectId", controller.updateProject);
routes.patch("/:projectId/company", controller.changeCompany);
routes.patch("/:projectId/manager", controller.changeManager);
routes.patch("/:projectId/status", controller.updateStatus);
routes.post("/:projectId/members", controller.createMember);
routes.patch("/:projectId/members/:memberId", controller.changeMember);
routes.delete("/:projectId/members/:memberId", controller.removeMember);
routes.post("/:projectId/equipments", controller.createEquipment);
routes.patch("/:projectId/equipments/:equipmentId", controller.updateEquipment);
routes.delete(
  "/:projectId/equipments/:equipmentId",
  controller.removeEquipment,
);

export default routes;
