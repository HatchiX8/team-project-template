import { getPrismaClient } from "@/infrastructure/database/client.js";
import { taipeiDayRange } from "@/infrastructure/database/dates.js";
import type { AppliedFilters } from "@/modules/dataAnalytics/analytics.types.js";

export function listProjectOptions() {
  return getPrismaClient().project.findMany({
    select: {
      id: true,
      name: true,
      code: true,
      companyId: true,
      company: { select: { id: true, name: true } },
    },
  });
}

export function findProject(id: string) {
  return getPrismaClient().project.findUnique({
    where: { id },
    select: { id: true, companyId: true },
  });
}

export function findCompany(id: string) {
  return getPrismaClient().company.findUnique({
    where: { id },
    select: { id: true },
  });
}

export function listReports(filters: AppliedFilters) {
  return getPrismaClient().projectReport.findMany({
    where: {
      createTime: {
        gte: taipeiDayRange(filters.startDate).gte,
        lt: taipeiDayRange(filters.endDate).lt,
      },
      ...(filters.projectId && { projectId: filters.projectId }),
      ...(filters.companyId && { project: { companyId: filters.companyId } }),
    },
    select: {
      createTime: true,
      status: true,
      accepterId: true,
      logs: {
        where: { type: "accept" },
        orderBy: [{ createTime: "asc" }, { id: "asc" }],
        take: 1,
        select: { createTime: true },
      },
      project: {
        select: {
          id: true,
          name: true,
          code: true,
          company: { select: { id: true, name: true } },
        },
      },
    },
  });
}
