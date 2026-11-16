import { Prisma } from "@prisma/client";

import { INTERNAL_COMPANY_ID } from "@/config/internal-company.js";
import { getPrismaClient } from "@/infrastructure/database/client.js";
import { createPaginatedData, type Pagination } from "@/shared/pagination.js";
import { staffRoles } from "@/shared/org-maintenance-schemas.js";

const database = getPrismaClient;

export function transaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  return database().$transaction(work);
}

export function findCompanyConflict(where: Prisma.CompanyWhereUniqueInput) {
  return database().company.findUnique({ where, select: { id: true } });
}

export function findCompany(tx: Prisma.TransactionClient, id: string) {
  return tx.company.findUnique({ where: { id } });
}

export function saveCompany(
  tx: Prisma.TransactionClient,
  id: string,
  data: Prisma.CompanyUncheckedUpdateInput,
) {
  return tx.company.update({ where: { id }, data });
}

export function findUser(tx: Prisma.TransactionClient, id: string) {
  return tx.user.findUnique({ where: { id } });
}

export function saveUser(
  tx: Prisma.TransactionClient,
  id: string,
  data: Prisma.UserUncheckedUpdateInput,
) {
  return tx.user.update({ where: { id }, data });
}

export function roleExists(tx: Prisma.TransactionClient, id: string) {
  return tx.role.count({ where: { id } });
}

export function countOtherAvailableAdmins(
  tx: Prisma.TransactionClient,
  id: string,
) {
  return tx.user.count({
    where: {
      id: { not: id },
      roleId: "admin",
      status: "active",
      companyId: { not: null },
    },
  });
}

export function countProjects(
  tx: Prisma.TransactionClient,
  where: Prisma.ProjectWhereInput,
) {
  return tx.project.count({ where });
}

export function countMemberships(tx: Prisma.TransactionClient, userId: string) {
  return tx.projectMember.count({ where: { userId } });
}

export function countOpenReports(
  tx: Prisma.TransactionClient,
  where: Prisma.ProjectReportWhereInput,
  now: Date,
) {
  return tx.projectReport.count({ where: { ...where, ...openReport(now) } });
}

export async function lockCompanyAssignments(
  tx: Prisma.TransactionClient,
  id: string,
) {
  await tx.$queryRaw`SELECT id FROM projects WHERE company_id = ${id} FOR UPDATE`;
  await tx.$queryRaw`
    SELECT r.id FROM projects p JOIN project_reports r ON r.project_id = p.id
    WHERE p.company_id = ${id} FOR UPDATE
  `;
}

export async function lockUserAssignments(
  tx: Prisma.TransactionClient,
  id: string,
) {
  await tx.$queryRaw`SELECT id FROM projects WHERE manager_user_id = ${id} FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM project_members WHERE user_id = ${id} FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM project_reports WHERE accepter_id = ${id} FOR UPDATE`;
}
const companyFields = {
  id: true,
  name: true,
  displayName: true,
  code: true,
  status: true,
  createTime: true,
  _count: { select: { projects: { where: { status: "active" } } } },
} as const satisfies Prisma.CompanySelect;
type CompanySummaryRow = Prisma.CompanyGetPayload<{
  select: typeof companyFields;
}>;
const orderBy = [{ createTime: "desc" }, { id: "asc" }] as const;
const roleNames = {
  handler: "一般人員",
  manager: "專案負責人",
  analyst: "分析人員",
  admin: "系統管理員",
};

function companySummary({ _count, ...company }: CompanySummaryRow) {
  return {
    ...company,
    isInternal: company.id === INTERNAL_COMPANY_ID,
    activeProjectCount: _count.projects,
  };
}

function literalContains(keyword: string) {
  return { contains: keyword.replace(/[\\%_]/g, "\\$&") };
}

export async function listCompanies(
  keyword: string | undefined,
  page: Pagination,
) {
  const match = keyword ? literalContains(keyword) : undefined;
  const where = match ? { OR: [{ name: match }, { code: match }] } : undefined;
  const [rows, total] = await Promise.all([
    database().company.findMany({
      where,
      orderBy: [...orderBy],
      skip: page.skip,
      take: page.take,
      select: { ...companyFields, bindingKey: true },
    }),
    database().company.count({ where }),
  ]);
  return createPaginatedData(
    rows.map(({ bindingKey, ...row }) => ({
      ...companySummary(row),
      bindingKey,
    })),
    total,
    page,
  );
}

export async function listUsers(
  type: "customer" | "staff",
  keyword: string | undefined,
  page: Pagination,
  actor: string,
) {
  const isStaff = type === "staff";
  const match = keyword ? literalContains(keyword) : undefined;
  const where: Prisma.UserWhereInput = {
    roleId: isStaff ? { in: [...staffRoles] } : "user",
    OR: match
      ? [
          { name: match },
          isStaff
            ? {
                roleId: {
                  in: staffRoles.filter((role) =>
                    roleNames[role].includes(keyword ?? ""),
                  ),
                },
              }
            : { company: { name: match } },
        ]
      : undefined,
  };
  const [rows, total] = await Promise.all([
    database().user.findMany({
      where,
      orderBy: [...orderBy],
      skip: page.skip,
      take: page.take,
      select: {
        id: true,
        name: true,
        roleId: true,
        status: true,
        createTime: true,
        company: { select: { id: true, name: true } },
        loginRecords: {
          where: { status: "success" },
          orderBy: { loggedInAt: "desc" },
          take: 1,
          select: { loggedInAt: true },
        },
      },
    }),
    database().user.count({ where }),
  ]);
  return createPaginatedData(
    rows.map(({ loginRecords, ...row }) =>
      isStaff
        ? {
            ...row,
            isSelf: row.id === actor,
            lastLoginAt: loginRecords[0]?.loggedInAt ?? null,
          }
        : row,
    ),
    total,
    page,
  );
}

export async function insertCompany(data: Prisma.CompanyUncheckedCreateInput) {
  return companySummary(
    await database().company.create({ data, select: companyFields }),
  );
}

function openReport(now: Date): Prisma.ProjectReportWhereInput {
  return {
    OR: [
      { status: "pending" },
      { status: "processing" },
      {
        status: "completed",
        rejectQuota: { gt: 0 },
        completeTime: { gt: new Date(now.getTime() - 86_400_000) },
      },
    ],
  };
}

export function lockCompany(tx: Prisma.TransactionClient, id: string) {
  return tx.$queryRaw`SELECT id FROM companies WHERE id = ${id} FOR UPDATE`;
}

export function lockUserAndAdmins(tx: Prisma.TransactionClient, id: string) {
  return tx.$queryRaw`SELECT id FROM users WHERE id = ${id} OR role_id = 'admin' ORDER BY id FOR UPDATE`;
}

export function revokeRefresh(
  tx: Prisma.TransactionClient,
  userId: string,
  updateId: string,
  now: Date,
) {
  return tx.refreshToken.updateMany({
    where: { userId, revokedAt: null, expiresAt: { gt: now } },
    data: { revokedAt: now, updateId, updateTime: now },
  });
}

export function isUniqueConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}
