export const groupings = ["company", "project", "month"] as const;
export type Grouping = (typeof groupings)[number];

export type AnalyticsFilters = {
  companyId: string;
  projectId: string;
  startDate: string;
  endDate: string;
  groupBy: Grouping;
};

export type AppliedFilters = Omit<
  AnalyticsFilters,
  "companyId" | "projectId"
> & {
  companyId: string | null;
  projectId: string | null;
};

export type AnalyticsMetrics = {
  count: number;
  averageHours: number | null;
  overdueCount: number;
};

export type AnalyticsRow = AnalyticsMetrics & { key: string; label: string };

export type AnalyticsOptions = {
  companies: { id: string; name: string }[];
  projects: { id: string; code: string; name: string; companyId: string }[];
};

export type AnalyticsSummary = {
  appliedFilters: AppliedFilters;
  rows: AnalyticsRow[];
  total: AnalyticsMetrics;
};
