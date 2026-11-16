import { http } from "@/lib/http";
import type { PaginatedData } from "@/types/api";
import type { Company, Person, Project } from "@/features/project";
import type { ProjectListItem } from "@/app/projects/_block/projectList/types";
import type {
  Equipment,
  Member,
} from "@/app/projects/[id]/_block/projectDetail/types";

export function listProjects(
  params: {
    keyword: string;
    companyId?: string;
    page: number;
    pageSize: number;
  },
  signal: AbortSignal,
) {
  return http.get<PaginatedData<ProjectListItem>>("/projects", {
    params,
    signal,
  });
}

export async function companyOptions(signal: AbortSignal): Promise<Company[]> {
  const rows = await http.get<Omit<Company, "internal">[]>(
    "/projects/company-options",
    { signal },
  );
  return rows.map((row) => ({ ...row, internal: false }));
}

export async function userOptions(
  type: "manager" | "member",
  signal: AbortSignal,
): Promise<Person[]> {
  const rows = await http.get<
    { id: string; name: string; roleId: Person["role"] }[]
  >("/projects/assignable-users", { params: { type }, signal });
  return rows.map(({ roleId, ...row }) => ({
    ...row,
    role: roleId,
    status: "active",
    companyId: null,
    eligibleOption: true,
  }));
}

export function projectPath(id: string) {
  return "/projects/" + encodeURIComponent(id);
}

export async function getProject(id: string, signal: AbortSignal) {
  type Detail = Omit<Project, "description" | "endDate"> & {
    description: string | null;
    endDate: string | null;
    reportCount: number;
  };
  const data = await http.get<Detail>(projectPath(id), { signal });
  return {
    ...data,
    description: data.description ?? "",
    endDate: data.endDate ?? "",
  };
}

export function listMembers(id: string, signal: AbortSignal) {
  return http.get<(Member & { memberId: number })[]>(
    projectPath(id) + "/members",
    { signal },
  );
}

export function listEquipments(id: string, signal: AbortSignal) {
  return http.get<Equipment[]>(projectPath(id) + "/equipments", { signal });
}
