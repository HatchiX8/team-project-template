import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import type { z } from "zod";

import { INTERNAL_COMPANY_ID } from "@/config/internal-company.js";
import { generateBindingKey } from "@/shared/binding-key.js";
import * as repo from "@/modules/orgMaintenance/maintenance.repository.js";
import type * as schema from "@/shared/org-maintenance-schemas.js";

const messages = {
  COMPANY_NOT_FOUND: "找不到公司",
  USER_NOT_FOUND: "找不到人員",
  COMPANY_NAME_CONFLICT: "公司名稱已存在",
  COMPANY_CODE_CONFLICT: "公司代碼已存在",
  INTERNAL_COMPANY_DISABLE_FORBIDDEN: "內部公司不可停用",
  COMPANY_HAS_ACTIVE_PROJECTS: "公司仍有啟用中的專案，無法停用",
  COMPANY_HAS_OPEN_REPORTS: "公司仍有未結回報單，無法停用",
  USER_COMPANY_UNBOUND: "人員尚未綁定公司，無法執行此操作",
  USER_ROLE_COMPANY_MISMATCH: "角色與所屬公司類型不符",
  ROLE_NOT_FOUND: "指定的角色不存在",
  LAST_AVAILABLE_ADMIN: "操作後必須保留至少一位可用系統管理員",
  USER_IS_PROJECT_MANAGER: "請先完成專案負責人交接",
  USER_IS_PROJECT_MEMBER: "請先解除專案成員指派",
  USER_HAS_OPEN_REPORT_ASSIGNMENTS: "請先完成未結回報單承接交接",
};
export class MaintenanceError extends Error {
  readonly status: 400 | 404;
  constructor(readonly code: keyof typeof messages) {
    super(messages[code]);
    this.status =
      code === "COMPANY_NOT_FOUND" || code === "USER_NOT_FOUND" ? 404 : 400;
  }
}
export const { listCompanies, listUsers } = repo;

async function checkCompanyConflicts(name: string, code: string) {
  if (await repo.findCompanyConflict({ name })) {
    throw new MaintenanceError("COMPANY_NAME_CONFLICT");
  }
  if (await repo.findCompanyConflict({ code })) {
    throw new MaintenanceError("COMPANY_CODE_CONFLICT");
  }
}

export async function createCompany(
  input: z.output<typeof schema.createCompany>,
  actor: string,
) {
  await checkCompanyConflicts(input.name, input.code);
  const id = randomUUID();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await repo.insertCompany({
        ...input,
        id,
        status: "pending",
        bindingKey: generateBindingKey(),
        createId: actor,
      });
    } catch (error) {
      if (!repo.isUniqueConflict(error)) throw error;
      await checkCompanyConflicts(input.name, input.code);
      if (attempt === 4) throw error;
    }
  }
  throw new Error("無法產生唯一的公司金鑰");
}

export async function updateCompany(
  id: string,
  input: z.output<typeof schema.updateCompany>,
  actor: string,
) {
  try {
    await repo.transaction(async (tx) => {
      await repo.lockCompany(tx, id);
      const company = await repo.findCompany(tx, id);
      if (!company) throw new MaintenanceError("COMPANY_NOT_FOUND");
      if (
        (input.name === undefined || input.name === company.name) &&
        (input.displayName === undefined ||
          input.displayName === company.displayName)
      )
        return;
      await repo.saveCompany(tx, id, {
        ...input,
        updateId: actor,
        updateTime: new Date(),
      });
    });
  } catch (error) {
    if (repo.isUniqueConflict(error))
      throw new MaintenanceError("COMPANY_NAME_CONFLICT");
    throw error;
  }
}

export async function updateCompanyStatus(
  id: string,
  status: z.output<typeof schema.status>,
  actor: string,
) {
  await repo.transaction(async (tx) => {
    await repo.lockCompany(tx, id);
    if (status === "disabled" && id !== INTERNAL_COMPANY_ID)
      await repo.lockCompanyAssignments(tx, id);
    const company = await repo.findCompany(tx, id);
    if (!company) throw new MaintenanceError("COMPANY_NOT_FOUND");
    if (company.status === status) return;
    const now = new Date();
    if (status === "disabled") {
      if (id === INTERNAL_COMPANY_ID)
        throw new MaintenanceError("INTERNAL_COMPANY_DISABLE_FORBIDDEN");
      if (await repo.countProjects(tx, { companyId: id, status: "active" })) {
        throw new MaintenanceError("COMPANY_HAS_ACTIVE_PROJECTS");
      }
      if (
        await repo.countOpenReports(tx, { project: { companyId: id } }, now)
      ) {
        throw new MaintenanceError("COMPANY_HAS_OPEN_REPORTS");
      }
    }
    await repo.saveCompany(tx, id, {
      status,
      updateId: actor,
      updateTime: now,
    });
  });
}

type UserUpdate = z.output<typeof schema.updateUser>;
type UserOperation = { kind: "edit"; data: UserUpdate } | { kind: "unbind" };

async function checkUserAssignments(
  tx: Prisma.TransactionClient,
  user: {
    id: string;
    roleId: string;
    status: string;
    companyId: string | null;
  },
  roleId: UserUpdate["roleId"],
  removingAccess: boolean,
  now: Date,
) {
  const { id } = user;
  if (
    user.roleId === "admin" &&
    user.status === "active" &&
    user.companyId !== null &&
    (removingAccess || (roleId !== undefined && roleId !== "admin")) &&
    !(await repo.countOtherAvailableAdmins(tx, id))
  ) {
    throw new MaintenanceError("LAST_AVAILABLE_ADMIN");
  }
  if (
    (removingAccess || roleId !== "manager") &&
    (await repo.countProjects(tx, { managerUserId: id }))
  ) {
    throw new MaintenanceError("USER_IS_PROJECT_MANAGER");
  }
  if (removingAccess || roleId === "manager" || roleId === "analyst") {
    if (await repo.countMemberships(tx, id)) {
      throw new MaintenanceError("USER_IS_PROJECT_MEMBER");
    }
    if (
      await repo.countOpenReports(
        tx,
        { accepterId: id, status: { not: "pending" } },
        now,
      )
    ) {
      throw new MaintenanceError("USER_HAS_OPEN_REPORT_ASSIGNMENTS");
    }
  }
}

/** 回傳交易完成後需要解除圖文選單的 LINE 帳號。 */
export async function changeUser(
  id: string,
  operation: UserOperation,
  actor: string,
) {
  return repo.transaction(async (tx) => {
    await repo.lockUserAndAdmins(tx, id);
    if (
      operation.kind === "unbind" ||
      operation.data.roleId ||
      operation.data.status === "disabled"
    ) {
      await repo.lockUserAssignments(tx, id);
    }
    const user = await repo.findUser(tx, id);
    if (!user) throw new MaintenanceError("USER_NOT_FOUND");
    const unbinding = operation.kind === "unbind";
    const input = operation.kind === "edit" ? operation.data : {};
    const roleId = input.roleId === user.roleId ? undefined : input.roleId;
    const disabling = input.status === "disabled" && user.status !== "disabled";
    if ((unbinding || roleId !== undefined) && user.companyId === null) {
      throw new MaintenanceError("USER_COMPANY_UNBOUND");
    }
    if (roleId !== undefined) {
      if ((user.companyId === INTERNAL_COMPANY_ID) === (roleId === "user")) {
        throw new MaintenanceError("USER_ROLE_COMPANY_MISMATCH");
      }
      if (!(await repo.roleExists(tx, roleId)))
        throw new MaintenanceError("ROLE_NOT_FOUND");
    }
    const now = new Date();
    if (unbinding || disabling || roleId !== undefined) {
      await checkUserAssignments(tx, user, roleId, unbinding || disabling, now);
      await repo.revokeRefresh(tx, id, actor, now);
    }
    if (
      unbinding ||
      roleId !== undefined ||
      (input.name !== undefined && input.name !== user.name) ||
      (input.status !== undefined && input.status !== user.status)
    ) {
      await repo.saveUser(tx, id, {
        ...input,
        ...(unbinding ? { companyId: null } : {}),
        updateId: actor,
        updateTime: now,
      });
    }
    return unbinding || disabling ? user.lineUserId : null;
  });
}
