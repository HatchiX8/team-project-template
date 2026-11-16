import type { Project } from "@/features/project";

export type ProjectListItem = Pick<
  Project,
  | "id"
  | "code"
  | "name"
  | "companyId"
  | "companyName"
  | "companyStatus"
  | "managerUserId"
  | "managerName"
  | "status"
> & {
  memberCount: number;
};
