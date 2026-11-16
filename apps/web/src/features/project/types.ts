// 專案管理畫面的資料模型。
export type Viewer = {
  id: string;
  name: string;
  role: "admin" | "manager" | "handler" | "analyst" | "user";
};

export type Company = {
  id: string;
  name: string;
  status: "active" | "pending" | "disabled";
  internal: boolean;
};

export type Person = {
  id: string;
  name: string;
  role: Viewer["role"];
  status: "active" | "disabled";
  companyId: string | null;
  eligibleOption?: boolean;
};

export type Project = {
  id: string;
  code: string;
  name: string;
  companyId: string;
  companyName: string;
  companyStatus: Company["status"];
  managerUserId: string;
  managerName: string;
  status: "active" | "disabled";
  startDate: string;
  endDate: string;
  description: string;
};
