import dayjs from "dayjs";
import ExcelJS from "exceljs";

import { ApplicationError } from "@/shared/application-error.js";
import * as repository from "@/modules/dataAnalytics/analytics.repository.js";
import type {
  FilterOptions,
  Summary,
  SummaryQuery,
} from "@/modules/dataAnalytics/analytics.types.js";

const timeZone = "Asia/Taipei";
const overdueMilliseconds = 15 * 60_000;

function invalidRequest(): never {
  throw new ApplicationError("invalid-input", "請求資料格式錯誤");
}

function compare(a: string, b: string, aId: string, bId: string) {
  return a.localeCompare(b, "zh-TW") || aId.localeCompare(bId);
}

export async function getFilterOptions(): Promise<FilterOptions> {
  const options = await repository.listProjectOptions();
  const companies = new Map(
    options.map(({ company }) => [company.id, company]),
  );
  const projects = options.map(({ id, name, code, companyId }) => ({
    id,
    name,
    code,
    companyId,
  }));
  return {
    companies: [...companies.values()].sort((a, b) =>
      compare(a.name, b.name, a.id, b.id),
    ),
    projects: projects.sort((a, b) => compare(a.code, b.code, a.id, b.id)),
  };
}

function newMetrics() {
  return {
    count: 0,
    acceptedCount: 0,
    acceptedMilliseconds: 0,
    overdueCount: 0,
  };
}

function collect(
  metrics: ReturnType<typeof newMetrics>,
  acceptedElapsed: number | null,
  overdue: boolean,
) {
  metrics.count += 1;
  if (acceptedElapsed !== null) {
    metrics.acceptedCount += 1;
    metrics.acceptedMilliseconds += acceptedElapsed;
  }
  if (overdue) metrics.overdueCount += 1;
}

function toMetrics(metrics: ReturnType<typeof newMetrics>): Summary["total"] {
  return {
    count: metrics.count,
    averageHours: metrics.acceptedCount
      ? metrics.acceptedMilliseconds / metrics.acceptedCount / 3_600_000
      : null,
    overdueCount: metrics.overdueCount,
  };
}

function reportGroup(
  report: Awaited<ReturnType<typeof repository.listReports>>[number],
  groupBy: SummaryQuery["groupBy"],
) {
  const { project } = report;
  switch (groupBy) {
    case "company":
      return {
        key: project.company.id,
        label: project.company.name,
        sort: project.company.name,
      };
    case "project":
      return {
        key: project.id,
        label: `${project.name} · ${project.code}`,
        sort: project.code,
      };
    case "month": {
      const month = dayjs(report.createTime).tz(timeZone).format("YYYY-MM");
      return { key: month, label: month.replace("-", "/"), sort: month };
    }
  }
}

export async function getSummary(query: SummaryQuery): Promise<Summary | null> {
  const now = dayjs();
  const today = now.tz(timeZone);
  const startDate = query.startDate ?? today.format("YYYY-MM-01");
  const endDate = query.endDate ?? today.format("YYYY-MM-DD");
  const lastDay = dayjs.utc(startDate).add(1, "year").subtract(1, "day");
  if (startDate > endDate || dayjs.utc(endDate).isAfter(lastDay, "day")) {
    invalidRequest();
  }

  const { companyId, projectId, groupBy } = query;
  if (projectId) {
    const project = await repository.findProject(projectId);
    if (!project) return null;
    if (
      companyId &&
      companyId.toLowerCase() !== project.companyId.toLowerCase()
    ) {
      invalidRequest();
    }
  } else if (companyId && !(await repository.findCompany(companyId))) {
    invalidRequest();
  }

  const appliedFilters = {
    companyId: companyId ?? null,
    projectId: projectId ?? null,
    startDate,
    endDate,
    groupBy,
  };
  const reports = await repository.listReports(appliedFilters);
  const total = newMetrics();
  const groups = new Map<
    string,
    ReturnType<typeof reportGroup> & {
      metrics: ReturnType<typeof newMetrics>;
    }
  >();
  for (const report of reports) {
    const group = reportGroup(report, groupBy);
    const row = groups.get(group.key) ?? { ...group, metrics: newMetrics() };
    groups.set(group.key, row);
    const accepted = report.logs[0];
    const elapsed = accepted
      ? dayjs(accepted.createTime).diff(report.createTime)
      : null;
    const stillPending =
      report.status === "pending" && report.accepterId === null;
    const overdue =
      elapsed === null
        ? stillPending && now.diff(report.createTime) > overdueMilliseconds
        : elapsed > overdueMilliseconds;
    collect(row.metrics, elapsed, overdue);
    collect(total, elapsed, overdue);
  }

  const rows = [...groups.values()]
    .sort((a, b) => compare(a.sort, b.sort, a.key, b.key))
    .map(({ key, label, metrics }) => ({ key, label, ...toMetrics(metrics) }));
  return { appliedFilters, rows, total: toMetrics(total) };
}

export async function exportSummary(
  query: SummaryQuery,
): Promise<Buffer | null> {
  const summary = await getSummary(query);
  if (!summary) return null;

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("統計分析");
  sheet.addRow(["分組名稱", "回報單件數", "平均接單時數", "逾時未接單次數"]);
  for (const row of summary.rows) {
    sheet.addRow([row.label, row.count, row.averageHours, row.overdueCount]);
  }
  const { count, averageHours, overdueCount } = summary.total;
  sheet.addRow(["整體合計", count, averageHours, overdueCount]);
  sheet.getColumn(3).numFmt = "0.00";
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
