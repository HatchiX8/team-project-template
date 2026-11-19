import * as repo from "@/modules/orgMaintenance/maintenance.repository.js";
import type { UserUpdate } from "@/modules/orgMaintenance/maintenance.types.js";

const messages = {
  USER_NOT_FOUND: "找不到人員",
  ROLE_NOT_FOUND: "指定的角色不存在",
  LAST_AVAILABLE_ADMIN: "操作後必須保留至少一位可用系統管理員",
};
export class MaintenanceError extends Error {
  readonly status: 400 | 404;
  constructor(readonly code: keyof typeof messages) {
    super(messages[code]);
    this.status = code === "USER_NOT_FOUND" ? 404 : 400;
  }
}
export const listUsers = repo.listUsers;

export async function changeUser(
  id: string,
  input: UserUpdate,
  actor: string,
): Promise<void> {
  await repo.transaction(async (tx) => {
    await repo.lockUserAndAdmins(tx, id);
    const user = await repo.findUser(tx, id);
    if (!user) throw new MaintenanceError("USER_NOT_FOUND");
    if (
      input.roleId !== undefined &&
      !(await repo.roleExists(tx, input.roleId))
    ) {
      throw new MaintenanceError("ROLE_NOT_FOUND");
    }
    const roleId = input.roleId ?? user.roleId;
    const status = input.status ?? user.status;
    if (
      user.roleId === "admin" &&
      user.status === "active" &&
      (roleId !== "admin" || status !== "active") &&
      !(await repo.countOtherAvailableAdmins(tx, id))
    ) {
      throw new MaintenanceError("LAST_AVAILABLE_ADMIN");
    }
    const name = input.name ?? user.name;
    if (name === user.name && roleId === user.roleId && status === user.status)
      return;
    await repo.saveUser(tx, id, {
      name,
      roleId,
      status,
      updateId: actor,
      updateTime: new Date(),
    });
  });
}
