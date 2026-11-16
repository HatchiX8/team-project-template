import { Prisma } from "@prisma/client";

import { getPrismaClient } from "@/infrastructure/database/client.js";
import type {
  LogEntry,
  NewReport,
  ReportListFilter,
  ReportListRow,
  ReportStatus,
  ReportVisibility,
} from "@/modules/errorReports/errorReports.types.js";

export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

// ---------------------------------------------------------------------------
// 查詢條件
// ---------------------------------------------------------------------------

function visibilityWhere(
  visibility: ReportVisibility,
): Prisma.ProjectReportWhereInput {
  switch (visibility.kind) {
    case "none":
      return { id: { in: [] } };
    case "all":
      return {};
    case "company":
      return { project: { companyId: visibility.companyId } };
    case "internal":
      return {
        OR: [
          { project: { members: { some: { userId: visibility.userId } } } },
          { project: { managerUserId: visibility.userId } },
          { accepterId: visibility.userId },
        ],
      };
  }
}

function listWhere(
  filter: ReportListFilter,
  includeStatus: boolean,
): Prisma.ProjectReportWhereInput {
  const conditions: Prisma.ProjectReportWhereInput[] = [
    visibilityWhere(filter.visibility),
  ];
  if (includeStatus && filter.status) {
    conditions.push({ status: filter.status });
  }
  if (filter.reporterId) conditions.push({ userId: filter.reporterId });
  if (filter.companyId) {
    conditions.push({ project: { companyId: filter.companyId } });
  }
  if (filter.projectId) conditions.push({ projectId: filter.projectId });
  if (filter.equipmentType) {
    conditions.push({ equipment: { type: filter.equipmentType } });
  }
  if (filter.overdueBefore) {
    conditions.push({
      status: "pending",
      createTime: { lt: filter.overdueBefore },
    });
  }
  if (filter.tracked) conditions.push({ isTracked: true });
  if (filter.createdFrom) {
    conditions.push({ createTime: { gte: filter.createdFrom } });
  }
  if (filter.keyword) {
    // 比對不分大小寫，依資料庫定序。
    const { value, internal } = filter.keyword;
    const keywordConditions: Prisma.ProjectReportWhereInput[] = [
      { code: { contains: value } },
      { content: { contains: value } },
    ];
    if (internal) {
      keywordConditions.push(
        { user: { name: { contains: value } } },
        { equipment: { code: { contains: value } } },
        { equipment: { name: { contains: value } } },
      );
    }
    conditions.push({ OR: keywordConditions });
  }
  return { AND: conditions };
}

const namedSelect = { select: { id: true, name: true } } as const;

// ---------------------------------------------------------------------------
// 使用者、專案與成員
// ---------------------------------------------------------------------------

export async function findUserCompanyId(
  userId: string,
): Promise<string | null> {
  const user = await getPrismaClient().user.findUnique({
    where: { id: userId },
    select: { companyId: true },
  });
  return user?.companyId ?? null;
}

export function findProject(projectId: string) {
  return getPrismaClient().project.findUnique({
    where: { id: projectId },
    select: { id: true, companyId: true, status: true },
  });
}

export function findEquipment(equipmentId: number) {
  return getPrismaClient().projectEquipment.findUnique({
    where: { id: equipmentId },
    select: { id: true, projectId: true },
  });
}

export function findMember(projectId: string, userId: string) {
  return getPrismaClient().projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: {
      type: true,
      user: { select: { id: true, name: true, status: true } },
    },
  });
}

export function findMembersByTypes(
  projectId: string,
  types: ("handler" | "backup")[],
) {
  return getPrismaClient().projectMember.findMany({
    where: { projectId, type: { in: types }, user: { status: "active" } },
    select: { type: true, user: { select: { id: true, name: true } } },
  });
}

// ---------------------------------------------------------------------------
// LINE 通知
// ---------------------------------------------------------------------------

/** 新建回報單通知所需內容，以及該專案啟用中接單人的 LINE 使用者識別。 */
export function findNewReportNotice(id: string) {
  return getPrismaClient().projectReport.findUnique({
    where: { id },
    select: {
      id: true,
      code: true,
      content: true,
      equipment: { select: { code: true, name: true } },
      project: {
        select: {
          name: true,
          members: {
            where: { type: "dispatcher", user: { status: "active" } },
            select: { user: { select: { lineUserId: true } } },
          },
        },
      },
    },
  });
}

/**
 * 逾時未接單通知的候選單：仍為 pending、建立時間不晚於 cutoff，且尚未發送逾時通知。
 * 依建立時間由舊到新，讓等待最久的單先處理。
 */
export function findOverdueNoticeCandidates(cutoff: Date) {
  return getPrismaClient().projectReport.findMany({
    where: { status: "pending", overdueStatus: false, createTime: { lte: cutoff } },
    orderBy: { createTime: "asc" },
    select: { id: true },
  });
}

/**
 * 發送前以條件式更新將 overdue_status 由 false 改為 true；回傳是否由本次取得發送權。
 * 已受理或已被其他執行改為 true 時回傳 false，不發送，避免重疊執行或重啟後重複發送。
 * 系統寫入不是使用者編輯，不更新 update_id／update_time。
 */
export async function claimOverdueNotice(id: string, cutoff: Date): Promise<boolean> {
  const result = await getPrismaClient().projectReport.updateMany({
    where: { id, status: "pending", overdueStatus: false, createTime: { lte: cutoff } },
    data: { overdueStatus: true },
  });
  return result.count === 1;
}

const lineRecipientSelect = {
  select: { lineUserId: true, status: true },
} as const;

/** 受理、結案、駁回通知所需內容，以及回報人與目前承接者的 LINE 使用者識別。 */
export function findReportNotice(id: string) {
  return getPrismaClient().projectReport.findUnique({
    where: { id },
    select: {
      id: true,
      code: true,
      resolutionResult: true,
      rejectReason: true,
      rejectQuota: true,
      equipment: { select: { code: true, name: true } },
      project: { select: { name: true } },
      user: lineRecipientSelect,
      accepter: lineRecipientSelect,
    },
  });
}

/**
 * LINE 通知寄出成功時 message_send_count +1。
 * 系統計數不是使用者編輯，不更新 update_id／update_time。
 */
export async function incrementMessageSendCount(id: string): Promise<void> {
  await getPrismaClient().projectReport.update({
    where: { id },
    data: { messageSendCount: { increment: 1 } },
  });
}

// ---------------------------------------------------------------------------
// 回報單查詢
// ---------------------------------------------------------------------------

/** 只回傳可見範圍內的回報單；不存在與不可見都回 null。 */
export function findVisibleReport(id: string, visibility: ReportVisibility) {
  return getPrismaClient().projectReport.findFirst({
    where: { AND: [{ id }, visibilityWhere(visibility)] },
    select: {
      id: true,
      status: true,
      projectId: true,
      userId: true,
      accepterId: true,
      rejectQuota: true,
      completeTime: true,
    },
  });
}

export function findReportDetail(id: string) {
  return getPrismaClient().projectReport.findUnique({
    where: { id },
    include: {
      project: {
        select: {
          id: true,
          name: true,
          company: namedSelect,
          manager: namedSelect,
          members: {
            where: { type: "dispatcher" },
            orderBy: { id: "asc" },
            select: { user: namedSelect },
          },
        },
      },
      equipment: { select: { id: true, code: true, name: true, type: true } },
      user: namedSelect,
      accepter: namedSelect,
      attachments: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          sizeBytes: true,
          createTime: true,
        },
      },
      logs: {
        orderBy: [{ createTime: "asc" }, { id: "asc" }],
        select: { type: true, createTime: true, user: namedSelect },
      },
      vendorTicket: {
        select: {
          content: true,
          completeTime: true,
          createTime: true,
          updateTime: true,
        },
      },
    },
  });
}

export async function findReportList(
  filter: ReportListFilter,
  page: { skip: number; take: number },
): Promise<{
  items: ReportListRow[];
  total: number;
  statusGroups: { status: ReportStatus; count: number }[];
}> {
  const prisma = getPrismaClient();
  const where = listWhere(filter, true);
  const [items, total, groups] = await Promise.all([
    prisma.projectReport.findMany({
      where,
      orderBy: [{ createTime: "desc" }, { code: "desc" }],
      skip: page.skip,
      take: page.take,
      select: {
        id: true,
        code: true,
        status: true,
        content: true,
        userId: true,
        isTracked: true,
        rejectQuota: true,
        rejectReason: true,
        createTime: true,
        completeTime: true,
        project: {
          select: { id: true, name: true, company: namedSelect },
        },
        equipment: { select: { id: true, code: true, name: true, type: true } },
        user: namedSelect,
        accepter: namedSelect,
      },
    }),
    prisma.projectReport.count({ where }),
    // 分頁籤數量套用除 status 以外的所有條件。
    prisma.projectReport.groupBy({
      by: ["status"],
      where: listWhere(filter, false),
      _count: { _all: true },
    }),
  ]);
  return {
    items,
    total,
    statusGroups: groups.map((group) => ({
      status: group.status,
      count: group._count._all,
    })),
  };
}

export async function countSummary(
  visibility: ReportVisibility,
  overdueBefore: Date,
  today: { gte: Date; lt: Date },
) {
  const prisma = getPrismaClient();
  const base = visibilityWhere(visibility);
  const count = (where: Prisma.ProjectReportWhereInput) =>
    prisma.projectReport.count({ where: { AND: [base, where] } });

  const [pending, processing, rejected, overdue, completedToday] =
    await Promise.all([
      count({ status: "pending" }),
      count({ status: "processing" }),
      count({ status: "processing", rejectReason: { not: null } }),
      count({ status: "pending", createTime: { lt: overdueBefore } }),
      count({ completeTime: { gte: today.gte, lt: today.lt } }),
    ]);
  return { pending, processing, rejected, overdue, completedToday };
}

// ---------------------------------------------------------------------------
// 建立回報單
// ---------------------------------------------------------------------------

/** 取當日最大單號，供 Service 產生下一個流水號。 */
export async function findLatestCodeWithPrefix(
  prefix: string,
): Promise<string | null> {
  const row = await getPrismaClient().projectReport.findFirst({
    where: { code: { startsWith: prefix } },
    orderBy: { code: "desc" },
    select: { code: true },
  });
  return row?.code ?? null;
}

/** 回報單、附件列與 create 操作紀錄在同一交易寫入。 */
export async function createReport(
  report: NewReport,
  code: string,
): Promise<void> {
  await getPrismaClient().$transaction(async (tx) => {
    await tx.projectReport.create({
      data: {
        id: report.id,
        code,
        projectId: report.projectId,
        equipmentId: report.equipmentId,
        userId: report.userId,
        content: report.content,
        createId: report.userId,
        createTime: report.now,
      },
    });
    if (report.attachments.length > 0) {
      await tx.reportAttachment.createMany({
        data: report.attachments.map((attachment) => ({
          reportId: report.id,
          originalName: attachment.originalName,
          storedName: attachment.storedName,
          path: attachment.path,
          mimeType: attachment.mimeType,
          sizeBytes: BigInt(attachment.sizeBytes),
          createId: report.userId,
          createTime: report.now,
        })),
      });
    }
    await tx.reportLog.create({
      data: {
        reportId: report.id,
        type: "create",
        userId: report.userId,
        createId: report.userId,
        createTime: report.now,
      },
    });
  });
}

// ---------------------------------------------------------------------------
// 狀態轉換：以條件式更新防止同時操作，與操作紀錄同一交易；條件不符時回 false。
// ---------------------------------------------------------------------------

async function updateWithLog(
  where: Prisma.ProjectReportWhereInput & { id: string },
  data: Prisma.ProjectReportUncheckedUpdateManyInput,
  actorId: string,
  now: Date,
  log: LogEntry,
): Promise<boolean> {
  return getPrismaClient().$transaction(async (tx) => {
    const { count } = await tx.projectReport.updateMany({
      where,
      data: { ...data, updateId: actorId, updateTime: now },
    });
    if (count === 0) return false;
    await tx.reportLog.create({
      data: {
        reportId: where.id,
        type: log.type,
        userId: log.userId,
        createId: actorId,
        createTime: now,
      },
    });
    return true;
  });
}

export function acceptReport(id: string, actorId: string, now: Date) {
  return updateWithLog(
    { id, status: "pending" },
    { status: "processing", accepterId: actorId },
    actorId,
    now,
    { type: "accept", userId: actorId },
  );
}

export function dispatchReport(
  id: string,
  data: {
    currentAccepterId: string | null;
    accepterId: string;
    /** undefined 表示保留原值 */
    dispatchDesc: string | null | undefined;
  },
  actorId: string,
  now: Date,
) {
  return updateWithLog(
    { id, status: "processing", accepterId: data.currentAccepterId },
    {
      accepterId: data.accepterId,
      ...(data.dispatchDesc !== undefined && {
        dispatchDesc: data.dispatchDesc,
      }),
    },
    actorId,
    now,
    { type: "dispatch", userId: data.accepterId },
  );
}

export function completeReport(
  id: string,
  data: { issueReason: string; resolutionResult: string },
  actorId: string,
  now: Date,
) {
  return updateWithLog(
    { id, status: "processing" },
    {
      status: "completed",
      completeTime: now,
      issueReason: data.issueReason,
      resolutionResult: data.resolutionResult,
    },
    actorId,
    now,
    { type: "complete", userId: actorId },
  );
}

export function rejectReport(
  id: string,
  data: { reason: string; completedAfter: Date },
  actorId: string,
  now: Date,
) {
  return updateWithLog(
    {
      id,
      status: "completed",
      rejectQuota: { gt: 0 },
      completeTime: { gt: data.completedAfter },
    },
    {
      status: "processing",
      rejectQuota: { decrement: 1 },
      rejectReason: data.reason,
      completeTime: null,
    },
    actorId,
    now,
    { type: "reject", userId: actorId },
  );
}

// ---------------------------------------------------------------------------
// 一般欄位更新：不寫操作紀錄。
// ---------------------------------------------------------------------------

/** expectedStatus 為 undefined 時不限制狀態。 */
export async function updateReportFields(
  id: string,
  expectedStatus: ReportStatus | undefined,
  data: {
    issueReason?: string | null;
    resolutionResult?: string | null;
    internalReply?: string | null;
    isTracked?: boolean;
  },
  actorId: string,
  now: Date,
): Promise<boolean> {
  const { count } = await getPrismaClient().projectReport.updateMany({
    where: { id, ...(expectedStatus && { status: expectedStatus }) },
    data: { ...data, updateId: actorId, updateTime: now },
  });
  return count > 0;
}

// ---------------------------------------------------------------------------
// 轉原廠工單
// ---------------------------------------------------------------------------

export async function vendorTicketExists(reportId: string): Promise<boolean> {
  const ticket = await getPrismaClient().vendorTicket.findUnique({
    where: { reportId },
    select: { id: true },
  });
  return ticket !== null;
}

export async function createVendorTicket(
  reportId: string,
  data: { content: string; completeTime: Date | null },
  actorId: string,
  now: Date,
): Promise<void> {
  await getPrismaClient().vendorTicket.create({
    data: {
      reportId,
      content: data.content,
      completeTime: data.completeTime,
      createId: actorId,
      createTime: now,
    },
  });
}

export async function updateVendorTicket(
  reportId: string,
  data: { content?: string; completeTime?: Date | null },
  actorId: string,
  now: Date,
): Promise<boolean> {
  const { count } = await getPrismaClient().vendorTicket.updateMany({
    where: { reportId },
    data: { ...data, updateId: actorId, updateTime: now },
  });
  return count > 0;
}

export async function deleteVendorTicket(reportId: string): Promise<boolean> {
  const { count } = await getPrismaClient().vendorTicket.deleteMany({
    where: { reportId },
  });
  return count > 0;
}

// ---------------------------------------------------------------------------
// 附件
// ---------------------------------------------------------------------------

export function findAttachment(id: number) {
  return getPrismaClient().reportAttachment.findUnique({
    where: { id },
    select: {
      reportId: true,
      originalName: true,
      path: true,
      mimeType: true,
    },
  });
}
