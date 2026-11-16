import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import type { z } from "zod";

import { INTERNAL_COMPANY_ID } from "@/config/internal-company.js";
import * as repository from "@/modules/projectManagement/project.repository.js";
import { ApplicationError } from "@/shared/application-error.js";
import type * as schema from "@/shared/project-management-schemas.js";

import {
  ProjectError,
  type Actor,
  type Change,
  type ReportOptionActor,
} from "@/modules/projectManagement/project.types.js";
import type { Pagination } from "@/shared/pagination.js";

function scope(actor: Actor) {
  return actor.roleId === "manager" ? { managerUserId: actor.userId } : {};
}

export function listProjects(
  actor: Actor,
  filters: { keyword?: string; companyId?: string },
  pagination: Pagination,
) {
  if (actor.roleId === "manager" && filters.companyId)
    throw new ApplicationError("forbidden");
  return repository.listProjects(scope(actor), filters, pagination);
}

export const listCompanyOptions = repository.listCompanyOptions;
export const listAssignableUsers = repository.listAssignableUsers;

export function getProject(id: string, actor: Actor) {
  return repository.getProject(id, scope(actor));
}

export function listMembers(id: string, actor: Actor) {
  return repository.listMembers(id, scope(actor));
}

export function listEquipments(id: string, actor: Actor) {
  return repository.listEquipments(id, scope(actor));
}

/** 客戶只看自己公司的 active 專案；系統管理員看全部專案（含 disabled）。 */
async function reportOptionScope(
  actor: ReportOptionActor,
): Promise<Prisma.ProjectWhereInput> {
  if (actor.roleId === "admin") return {};
  const companyId = await repository.findUserCompanyId(actor.userId);
  // requireAuth 已擋下未綁公司的帳號；仍不可在缺公司時退回不篩選。
  if (!companyId) throw new ApplicationError("forbidden");
  return { companyId, status: "active" };
}

export async function listReportProjectOptions(actor: ReportOptionActor) {
  return repository.listReportProjectOptions(await reportOptionScope(actor));
}

export async function listReportEquipmentOptions(
  id: string,
  actor: ReportOptionActor,
) {
  return repository.listReportEquipmentOptions(
    id,
    await reportOptionScope(actor),
  );
}

async function transaction(
  actor: Actor,
  work: (tx: repository.Tx, actor: Actor) => Promise<void>,
) {
  return repository.transaction(async (tx) => {
    const user = await repository.findActor(tx, actor.userId);
    if (
      user?.status !== "active" ||
      user.company?.status !== "active" ||
      (user.roleId !== "admin" && user.roleId !== "manager")
    ) {
      throw new ApplicationError("forbidden");
    }
    await work(tx, { userId: actor.userId, roleId: user.roleId });
  });
}

async function eligibleCompany(tx: repository.Tx, companyId: string) {
  const company = await repository.findCompany(tx, companyId);
  if (!company) throw new ProjectError("COMPANY_NOT_FOUND");
  if (companyId.toLowerCase() === INTERNAL_COMPANY_ID.toLowerCase())
    throw new ProjectError("PROJECT_COMPANY_NOT_ELIGIBLE");
  if (company.status !== "active")
    throw new ProjectError("PROJECT_COMPANY_INACTIVE");
}

async function issueCode(
  tx: repository.Tx,
  companyId: string,
  audit: { updateId: string; updateTime: Date },
) {
  const company = await repository.incrementSequence(tx, companyId, audit);
  return (
    company.code + "-" + company.lastProjectSequence.toString().padStart(3, "0")
  );
}

async function eligibleUser(
  tx: repository.Tx,
  id: string,
  type: "member" | "manager",
) {
  const user = await repository.findUser(tx, id);
  if (!user) throw new ProjectError("USER_NOT_FOUND");
  const roles = type === "manager" ? ["manager"] : ["handler", "admin"];
  if (
    user.status !== "active" ||
    !user.companyId ||
    !roles.includes(user.roleId)
  ) {
    throw new ProjectError(
      type === "manager"
        ? "PROJECT_MANAGER_NOT_ELIGIBLE"
        : "PROJECT_MEMBER_NOT_ELIGIBLE",
    );
  }
}

function validateDates(startDate: Date, endDate: Date | null) {
  if (endDate && endDate < startDate)
    throw new ApplicationError("invalid-input", "請求資料格式錯誤");
}

export function createProject(
  input: z.output<typeof schema.createProject>,
  actor: Actor,
) {
  return transaction(actor, async (tx, current) => {
    if (
      current.roleId === "manager" &&
      input.managerUserId.toLowerCase() !== current.userId.toLowerCase()
    )
      throw new ApplicationError("forbidden");
    const startDate = new Date(input.startDate);
    const endDate = input.endDate ? new Date(input.endDate) : null;
    validateDates(startDate, endDate);
    await eligibleCompany(tx, input.companyId);
    await eligibleUser(tx, input.managerUserId, "manager");
    const audit = { updateId: current.userId, updateTime: new Date() };
    const code = await issueCode(tx, input.companyId, audit);
    await repository.insertProject(tx, {
      ...input,
      id: randomUUID(),
      code,
      startDate,
      endDate,
      createId: current.userId,
    });
  });
}

async function assertEquipmentCode(
  tx: repository.Tx,
  projectId: string,
  code: string,
  id?: number,
) {
  const rows = await repository.findEquipmentCodes(tx, projectId, id);
  if (
    rows.some(
      (row) =>
        row.code.trim().replace(/[a-z]/g, (letter) => letter.toUpperCase()) ===
        code,
    )
  ) {
    throw new ProjectError("EQUIPMENT_CODE_CONFLICT");
  }
}

export function changeProject(id: string, change: Change, actor: Actor) {
  return transaction(actor, async (tx, current) => {
    if (change.kind === "company" && current.roleId !== "admin")
      throw new ApplicationError("forbidden");
    const project = await repository.findProjectForChange(
      tx,
      id,
      scope(current),
    );
    if (!project) throw new ProjectError("PROJECT_NOT_FOUND");
    const audit = { updateId: current.userId, updateTime: new Date() };
    const update = (data: Prisma.ProjectUncheckedUpdateInput) =>
      repository.updateProject(tx, id, { ...data, ...audit });

    switch (change.kind) {
      case "edit": {
        const { name, startDate, endDate, description } = change.input;
        const start =
          startDate === undefined ? project.startDate : new Date(startDate);
        const end =
          endDate === undefined
            ? project.endDate
            : endDate === null
              ? null
              : new Date(endDate);
        validateDates(start, end);
        if (
          (name === undefined || name === project.name) &&
          start.getTime() === project.startDate.getTime() &&
          end?.getTime() === project.endDate?.getTime() &&
          (description === undefined || description === project.description)
        )
          return;
        await update({ name, startDate: start, endDate: end, description });
        return;
      }
      case "company": {
        if (change.companyId.toLowerCase() === project.companyId.toLowerCase())
          return;
        await eligibleCompany(tx, change.companyId);
        if (await repository.countReports(tx, { projectId: id }))
          throw new ProjectError("PROJECT_HAS_REPORTS");
        const code = await issueCode(tx, change.companyId, audit);
        await update({ companyId: change.companyId, code });
        return;
      }
      case "manager":
        if (
          change.managerUserId.toLowerCase() ===
          project.managerUserId.toLowerCase()
        )
          return;
        await eligibleUser(tx, change.managerUserId, "manager");
        await update({ managerUserId: change.managerUserId });
        return;
      case "status":
        if (change.status === project.status) return;
        if (change.status === "active" && project.company.status !== "active")
          throw new ProjectError("PROJECT_COMPANY_INACTIVE");
        await update({ status: change.status });
        return;
      case "addMember": {
        if (project.status !== "active")
          throw new ProjectError("PROJECT_DISABLED");
        const { userId, type } = change.input;
        await eligibleUser(tx, userId, "member");
        if (await repository.findMembership(tx, id, userId)) {
          throw new ProjectError("PROJECT_MEMBER_ALREADY_EXISTS");
        }
        await repository.insertMember(tx, {
          projectId: id,
          userId,
          type,
          createId: current.userId,
        });
        return;
      }
      case "changeMember":
      case "removeMember": {
        const member = await repository.findMember(tx, id, change.id);
        if (!member) throw new ProjectError("PROJECT_MEMBER_NOT_FOUND");
        if (change.kind === "changeMember") {
          if (change.type !== member.type) {
            await repository.updateMember(tx, member.id, {
              type: change.type,
              ...audit,
            });
          }
          return;
        }
        if (
          await repository.countReports(tx, {
            projectId: id,
            accepterId: member.userId,
            ...repository.openReports(audit.updateTime),
          })
        ) {
          throw new ProjectError("PROJECT_MEMBER_HAS_OPEN_REPORTS");
        }
        await repository.deleteMember(tx, member.id);
        return;
      }
      case "addEquipment":
        if (project.status !== "active")
          throw new ProjectError("PROJECT_DISABLED");
        await assertEquipmentCode(tx, id, change.input.code);
        await repository.insertEquipment(tx, {
          ...change.input,
          projectId: id,
          createId: current.userId,
        });
        return;
      case "editEquipment":
      case "removeEquipment": {
        const equipment = await repository.findEquipment(tx, id, change.id);
        if (!equipment) throw new ProjectError("PROJECT_EQUIPMENT_NOT_FOUND");
        if (change.kind === "removeEquipment") {
          if (await repository.countReports(tx, { equipmentId: equipment.id }))
            throw new ProjectError("EQUIPMENT_IN_USE");
          await repository.deleteEquipment(tx, equipment.id);
          return;
        }
        const { name, code, type } = change.input;
        if (code !== undefined && code !== equipment.code)
          await assertEquipmentCode(tx, id, code, equipment.id);
        if (
          (name === undefined || name === equipment.name) &&
          (code === undefined || code === equipment.code) &&
          (type === undefined || type === equipment.type)
        )
          return;
        await repository.updateEquipment(tx, equipment.id, {
          ...change.input,
          ...audit,
        });
      }
    }
  });
}
