export type MaintenanceTab = "company" | "customer" | "staff";
export type Status = "active" | "pending" | "disabled";
export type StaffRole = "admin" | "manager" | "handler" | "analyst";

export type Company = {
  id: string;
  createdAt: string;
  name: string;
  displayName: string;
  ident: string;
  key: string | null;
  status: Status;
  internal: boolean;
  projects: number;
};
export type Person = {
  id: string;
  createdAt: string;
  name: string;
  status: Status;
  companyId: string | null;
  companyName: string | null;
  role: StaffRole | "user";
  lastLogin?: string | null;
  self?: boolean;
};

export type MaintenanceAction = {
  kind: "add" | "edit" | "activate" | "disable" | "unbind";
  tab: MaintenanceTab;
  item?: Company | Person;
};
