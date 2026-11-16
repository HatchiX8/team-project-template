import { http } from "@/lib/http";
import type { PaginatedData } from "@/types/api";
import type {
  Company,
  Person,
} from "@/app/maintenance/_block/maintenancePanel/comps/preview-data";

type CompanyDto = {
  id: string;
  name: string;
  displayName: string;
  code: string;
  bindingKey: string | null;
  status: Company["status"];
  isInternal: boolean;
  activeProjectCount: number;
  createTime: string;
};
type UserDto = {
  id: string;
  name: string;
  roleId: Person["role"];
  status: "active" | "disabled";
  company: { id: string; name: string } | null;
  createTime: string;
  lastLoginAt?: string | null;
  isSelf?: boolean;
};
type ListParams = { keyword: string; page: number; pageSize: number };

export async function listCompanies(params: ListParams, signal: AbortSignal) {
  const data = await http.get<PaginatedData<CompanyDto>>("/companies", {
    params,
    signal,
  });
  return {
    ...data,
    items: data.items.map((row): Company => ({
      id: row.id,
      name: row.name,
      displayName: row.displayName,
      ident: row.code,
      key: row.bindingKey,
      status: row.status,
      internal: row.isInternal,
      projects: row.activeProjectCount,
      createdAt: row.createTime,
    })),
  };
}

export async function listUsers(
  type: "customer" | "staff",
  params: ListParams,
  signal: AbortSignal,
) {
  const data = await http.get<PaginatedData<UserDto>>("/users", {
    params: { ...params, type },
    signal,
  });
  return {
    ...data,
    items: data.items.map((row): Person => ({
      id: row.id,
      name: row.name,
      role: row.roleId,
      status: row.status,
      companyId: row.company?.id ?? null,
      companyName: row.company?.name ?? null,
      createdAt: row.createTime,
      lastLogin: row.lastLoginAt,
      self: row.isSelf,
    })),
  };
}
