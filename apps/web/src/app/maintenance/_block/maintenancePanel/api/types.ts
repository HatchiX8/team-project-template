import type { AuthUser } from "@/store/auth";
export type Person = {
  id: string;
  name: string;
  roleId: AuthUser["roleId"];
  status: "active" | "disabled";
  createTime: string;
  isSelf: boolean;
};
export type ListParams = { keyword: string; page: number; pageSize: number };
export type UserUpdate = Partial<Pick<Person, "name" | "roleId" | "status">>;
