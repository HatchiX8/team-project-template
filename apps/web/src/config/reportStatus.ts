export const reportStatuses = [
  "pending",
  "processing",
  "completed",
] as const;
export type ReportStatus = (typeof reportStatuses)[number];

export const reportStatusClass: Record<ReportStatus, string> = {
  pending: "bg-warning-bg text-warning",
  processing: "bg-info-bg text-info",
  completed: "bg-success-bg text-success",
};
