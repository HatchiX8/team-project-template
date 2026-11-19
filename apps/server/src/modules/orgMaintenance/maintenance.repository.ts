import type { Prisma } from "@prisma/client";
import { getPrismaClient } from "@/infrastructure/database/client.js";
import { createPaginatedData, type Pagination } from "@/shared/pagination.js";

export function transaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  return getPrismaClient().$transaction(work);
}
export function lockUserAndAdmins(tx: Prisma.TransactionClient, id: string) {
  // SQL 固定，id 以 driver 參數綁定；鎖定順序一致，序列化管理員更新。
  return tx.$queryRaw`SELECT id FROM users WHERE id = ${id} OR role_id = 'admin' ORDER BY id FOR UPDATE`;
}
export function findUser(tx: Prisma.TransactionClient, id: string) {
  return tx.user.findUnique({ where: { id } });
}
export function roleExists(tx: Prisma.TransactionClient, id: string) {
  return tx.role.count({ where: { id } });
}
export function countOtherAvailableAdmins(
  tx: Prisma.TransactionClient,
  id: string,
) {
  return tx.user.count({
    where: { id: { not: id }, roleId: "admin", status: "active" },
  });
}
export function saveUser(
  tx: Prisma.TransactionClient,
  id: string,
  data: Prisma.UserUncheckedUpdateInput,
) {
  return tx.user.update({ where: { id }, data });
}
export async function listUsers(
  keyword: string | undefined,
  page: Pagination,
  actor: string,
) {
  const where: Prisma.UserWhereInput = keyword
    ? { name: { contains: keyword.replace(/[\\%_]/g, "\\$&") } }
    : {};
  const db = getPrismaClient();
  const [rows, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: [{ createTime: "desc" }, { id: "asc" }],
      skip: page.skip,
      take: page.take,
      select: {
        id: true,
        name: true,
        roleId: true,
        status: true,
        createTime: true,
      },
    }),
    db.user.count({ where }),
  ]);
  return createPaginatedData(
    rows.map((row) => ({ ...row, isSelf: row.id === actor })),
    total,
    page,
  );
}
