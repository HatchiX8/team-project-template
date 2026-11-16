import type { ReportType } from "@/config/reportType";

/** 對應 list-report-project-options；客戶只會拿到 active 專案，系統管理員可能拿到 disabled。 */
export type ReportProjectOption = {
  id: string;
  code: string;
  name: string;
  companyName: string;
  status: "active" | "disabled";
};

/** 對應 create-error-report 的回應；完整欄位同 get-error-report，建單頁只用到單號。 */
export type CreatedReport = {
  id: string;
  code: string;
};

/** 對應 list-report-equipment-options；`id` 即建單時送出的 `equipmentId`。 */
export type ReportEquipmentOption = {
  id: number;
  code: string;
  name: string;
  type: ReportType;
};
