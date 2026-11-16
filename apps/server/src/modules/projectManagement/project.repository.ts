import { Prisma } from "@prisma/client";

import { INTERNAL_COMPANY_ID } from "@/config/internal-company.js";
import { getPrismaClient } from "@/infrastructure/database/client.js";
import { createPaginatedData, type Pagination } from "@/shared/pagination.js";

const projectFields = {
  id: true,
  name: true,
  code: true,
  status: true,
  companyId: true,
  managerUserId: true,
  company: { select: { name: true, status: true } },
  manager: { select: { name: true } },
} satisfies Prisma.ProjectSelect;

type ProjectRow = Prisma.ProjectGetPayload<{ select: typeof projectFields }>;

function projectCommon({ company, manager, ...project }: ProjectRow) {
  return {
    ...project,
    companyName: company.name,
    companyStatus: company.status,
    managerName: manager.name,
  };
}

export async function listProjects(
  scope: Prisma.ProjectWhereInput,
  filters: { keyword?: string; companyId?: string },
  pagination: Pagination,
) {
  const { keyword, companyId } = filters;
  const where: Prisma.ProjectWhereInput = {
    ...scope,
    companyId,
    ...(keyword && {
      OR: [{ name: { contains: keyword } }, { code: { contains: keyword } }],
    }),
  };
  const db = getPrismaClient();
  const [rows, total] = await db.$transaction([
    db.project.findMany({
      where,
      orderBy: [{ createTime: "desc" }, { id: "asc" }],
      skip: pagination.skip,
      take: pagination.take,
      select: { ...projectFields, _count: { select: { members: true } } },
    }),
    db.project.count({ where }),
  ]);
  return createPaginatedData(
    rows.map(({ _count, ...row }) => ({
      ...projectCommon(row),
      memberCount: _count.members,
    })),
    total,
    pagination,
  );
}

export async function getProject(id: string, scope: Prisma.ProjectWhereInput) {
  const row = await getPrismaClient().project.findFirst({
    where: { id, ...scope },
    select: {
      ...projectFields,
      startDate: true,
      endDate: true,
      description: true,
      _count: { select: { reports: true } },
    },
  });
  if (!row) return null;
  const { startDate, endDate, description, _count, ...project } = row;
  return {
    ...projectCommon(project),
    startDate: startDate.toISOString().slice(0, 10),
    endDate: endDate?.toISOString().slice(0, 10) ?? null,
    description,
    reportCount: _count.reports,
  };
}

export function listCompanyOptions() {
  return getPrismaClient().company.findMany({
    where: { id: { not: INTERNAL_COMPANY_ID } },
    select: { id: true, name: true, status: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
}

export function listAssignableUsers(type: "member" | "manager") {
  return getPrismaClient().user.findMany({
    where: {
      status: "active",
      companyId: { not: null },
      roleId: { in: type === "manager" ? ["manager"] : ["handler", "admin"] },
    },
    select: { id: true, name: true, roleId: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
}

export function openReports(now: Date): Prisma.ProjectReportWhereInput {
  return {
    OR: [
      { status: "processing" },
      {
        status: "completed",
        completeTime: { gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
        rejectQuota: { gt: 0 },
      },
    ],
  };
}

export async function listMembers(id: string, scope: Prisma.ProjectWhereInput) {
  const project = await getPrismaClient().project.findFirst({
    where: { id, ...scope },
    select: {
      members: {
        select: {
          id: true,
          userId: true,
          user: { select: { name: true } },
          type: true,
        },
        orderBy: [{ user: { name: "asc" } }, { id: "asc" }],
      },
      reports: {
        where: { ...openReports(new Date()), accepterId: { not: null } },
        select: { accepterId: true, code: true },
        orderBy: { code: "asc" },
      },
    },
  });
  if (!project) return null;
  const codes = new Map<string | null, string[]>();
  for (const report of project.reports) {
    const existing = codes.get(report.accepterId) ?? [];
    existing.push(report.code);
    codes.set(report.accepterId, existing);
  }
  const order = { dispatcher: 0, handler: 1, backup: 2 };
  return project.members
    .sort((left, right) => order[left.type] - order[right.type])
    .map((member) => ({
      memberId: member.id,
      userId: member.userId,
      name: member.user.name,
      type: member.type,
      unresolvedReportCodes: codes.get(member.userId) ?? [],
    }));
}

export async function listEquipments(
  id: string,
  scope: Prisma.ProjectWhereInput,
) {
  const project = await getPrismaClient().project.findFirst({
    where: { id, ...scope },
    select: {
      equipments: {
        select: {
          id: true,
          name: true,
          code: true,
          type: true,
          _count: { select: { reports: true } },
        },
        orderBy: [{ code: "asc" }, { id: "asc" }],
      },
    },
  });
  return (
    project?.equipments.map(({ _count, ...equipment }) => ({
      ...equipment,
      referenced: _count.reports > 0,
    })) ?? null
  );
}

export async function findUserCompanyId(id: string) {
  const user = await getPrismaClient().user.findUnique({
    where: { id },
    select: { companyId: true },
  });
  return user?.companyId ?? null;
}

export async function listReportProjectOptions(
  scope: Prisma.ProjectWhereInput,
) {
  const rows = await getPrismaClient().project.findMany({
    where: scope,
    select: {
      id: true,
      code: true,
      name: true,
      status: true,
      company: { select: { name: true } },
    },
    orderBy: [{ code: "asc" }, { id: "asc" }],
  });
  return rows.map(({ company, ...project }) => ({
    ...project,
    companyName: company.name,
  }));
}

export async function listReportEquipmentOptions(
  id: string,
  scope: Prisma.ProjectWhereInput,
) {
  const project = await getPrismaClient().project.findFirst({
    where: { id, ...scope },
    select: {
      equipments: {
        select: { id: true, code: true, name: true, type: true },
        orderBy: [{ code: "asc" }, { id: "asc" }],
      },
    },
  });
  return project?.equipments ?? null;
}

export type Tx = Prisma.TransactionClient;

export async function transaction(work: (tx: Tx) => Promise<void>) {
  // Serializable protects application-level equipment uniqueness and reference checks.
  for (let attempt = 1; ; attempt++) {
    try {
      await getPrismaClient().$transaction(work, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
      return;
    } catch (error) {
      if (
        attempt >= 3 ||
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2034"
      )
        throw error;
    }
  }
}

export function findActor(tx: Tx, id: string) {
  return tx.user.findUnique({
    where: { id },
    select: {
      status: true,
      roleId: true,
      company: { select: { status: true } },
    },
  });
}

export function findCompany(tx: Tx, id: string) {
  return tx.company.findUnique({ where: { id }, select: { status: true } });
}

export function findUser(tx: Tx, id: string) {
  return tx.user.findUnique({
    where: { id },
    select: { status: true, roleId: true, companyId: true },
  });
}

export function incrementSequence(
  tx: Tx,
  id: string,
  audit: { updateId: string; updateTime: Date },
) {
  return tx.company.update({
    where: { id },
    data: { lastProjectSequence: { increment: 1 }, ...audit },
    select: { code: true, lastProjectSequence: true },
  });
}

export function findProjectForChange(
  tx: Tx,
  id: string,
  scope: Prisma.ProjectWhereInput,
) {
  return tx.project.findFirst({
    where: { id, ...scope },
    include: { company: { select: { status: true } } },
  });
}

export function insertProject(
  tx: Tx,
  data: Prisma.ProjectUncheckedCreateInput,
) {
  return tx.project.create({ data });
}

export function updateProject(
  tx: Tx,
  id: string,
  data: Prisma.ProjectUncheckedUpdateInput,
) {
  return tx.project.update({ where: { id }, data });
}

export function countReports(tx: Tx, where: Prisma.ProjectReportWhereInput) {
  return tx.projectReport.count({ where });
}

export function findMembership(tx: Tx, projectId: string, userId: string) {
  return tx.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  });
}

export function findMember(tx: Tx, projectId: string, id: number) {
  return tx.projectMember.findFirst({ where: { projectId, id } });
}

export function insertMember(
  tx: Tx,
  data: Prisma.ProjectMemberUncheckedCreateInput,
) {
  return tx.projectMember.create({ data });
}

export function updateMember(
  tx: Tx,
  id: number,
  data: Prisma.ProjectMemberUncheckedUpdateInput,
) {
  return tx.projectMember.update({ where: { id }, data });
}

export function deleteMember(tx: Tx, id: number) {
  return tx.projectMember.delete({ where: { id } });
}

export function findEquipmentCodes(tx: Tx, projectId: string, id?: number) {
  return tx.projectEquipment.findMany({
    where: { projectId, ...(id !== undefined && { id: { not: id } }) },
    select: { code: true },
  });
}

export function findEquipment(tx: Tx, projectId: string, id: number) {
  return tx.projectEquipment.findFirst({ where: { projectId, id } });
}

export function insertEquipment(
  tx: Tx,
  data: Prisma.ProjectEquipmentUncheckedCreateInput,
) {
  return tx.projectEquipment.create({ data });
}

export function updateEquipment(
  tx: Tx,
  id: number,
  data: Prisma.ProjectEquipmentUncheckedUpdateInput,
) {
  return tx.projectEquipment.update({ where: { id }, data });
}

export function deleteEquipment(tx: Tx, id: number) {
  return tx.projectEquipment.delete({ where: { id } });
}
