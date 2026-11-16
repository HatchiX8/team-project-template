import { Router } from "express";

import { createMaintenanceController } from "@/modules/orgMaintenance/maintenance.controller.js";

export function createMaintenanceRoutes(
  unlinkRichMenu: (lineUserId: string) => Promise<void>,
) {
  const companies = Router();
  const users = Router();
  const controller = createMaintenanceController(unlinkRichMenu);

  companies.get("/", controller.listCompanies);
  companies.post("/", controller.createCompany);
  companies.patch("/:companyId", controller.updateCompany);
  companies.patch("/:companyId/status", controller.updateCompanyStatus);
  users.get("/", controller.listUsers);
  users.patch("/:userId", controller.updateUser);
  users.post("/:userId/unbind-company", controller.unbindUser);

  return { companies, users };
}
