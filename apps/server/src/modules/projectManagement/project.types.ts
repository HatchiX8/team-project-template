import type { z } from "zod";
import type * as schema from "@/shared/project-management-schemas.js";

const errors = {
  PROJECT_NOT_FOUND: [404, "找不到專案"],
  COMPANY_NOT_FOUND: [404, "找不到公司"],
  USER_NOT_FOUND: [404, "找不到人員"],
  PROJECT_MEMBER_NOT_FOUND: [404, "找不到專案成員"],
  PROJECT_EQUIPMENT_NOT_FOUND: [404, "找不到專案設備"],
  PROJECT_COMPANY_NOT_ELIGIBLE: [400, "指定公司不符合專案所屬公司資格"],
  PROJECT_COMPANY_INACTIVE: [400, "指定公司未啟用，無法執行此操作"],
  PROJECT_MANAGER_NOT_ELIGIBLE: [400, "指定人員不符合專案負責人資格"],
  PROJECT_DISABLED: [400, "專案已停用，無法新增設備或成員"],
  PROJECT_HAS_REPORTS: [400, "專案已有回報單，無法變更公司"],
  EQUIPMENT_CODE_CONFLICT: [400, "同一專案的設備代碼已存在"],
  EQUIPMENT_IN_USE: [400, "設備已被回報單引用，無法刪除"],
  PROJECT_MEMBER_NOT_ELIGIBLE: [400, "指定人員不符合專案成員資格"],
  PROJECT_MEMBER_ALREADY_EXISTS: [400, "該人員已是此專案成員"],
  PROJECT_MEMBER_HAS_OPEN_REPORTS: [400, "請先改派該成員承接的未結回報單"],
} as const;

export class ProjectError extends Error {
  readonly status: 400 | 404;

  constructor(readonly code: keyof typeof errors) {
    super(errors[code][1]);
    this.status = errors[code][0];
  }
}

export type Actor = { userId: string; roleId: "admin" | "manager" };
/** 建單選單的操作者；只開放客戶與系統管理員。 */
export type ReportOptionActor = { userId: string; roleId: "user" | "admin" };
export type ProjectUpdate = z.output<typeof schema.updateProject>;
export type Equipment = z.output<typeof schema.createEquipment>;
export type Member = z.output<typeof schema.createMember>;
export type Change =
  | { kind: "edit"; input: ProjectUpdate }
  | { kind: "company"; companyId: string }
  | { kind: "manager"; managerUserId: string }
  | { kind: "status"; status: "active" | "disabled" }
  | { kind: "addMember"; input: Member }
  | { kind: "changeMember"; id: number; type: Member["type"] }
  | { kind: "removeMember"; id: number }
  | { kind: "addEquipment"; input: Equipment }
  | { kind: "editEquipment"; id: number; input: Partial<Equipment> }
  | { kind: "removeEquipment"; id: number };
