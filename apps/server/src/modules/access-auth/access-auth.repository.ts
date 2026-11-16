import { getPrismaClient } from "@/infrastructure/database/client.js";

export function findAccessUser(id: string) {
  return getPrismaClient().user.findUnique({
    where: { id },
    select: {
      id: true,
      roleId: true,
      status: true,
      companyId: true,
      company: { select: { status: true } },
    },
  });
}
