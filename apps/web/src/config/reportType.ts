export const reportTypes = ["hardware", "software"] as const;
export type ReportType = (typeof reportTypes)[number];

export const reportTypeClass: Record<ReportType, string> = {
  hardware: "bg-info-bg text-info",
  software: "bg-primary-100 text-subtle-text",
};
