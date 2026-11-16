import type { Project } from "@/features/project";

export type MemberType = "dispatcher" | "handler" | "backup";

export type Member = {
  memberId?: number;
  userId: string;
  name: string;
  type: MemberType;
  // 由 API 回傳目前承接的未結回報單號。
  unresolvedReportCodes: readonly string[];
};

export type Equipment = {
  id: number;
  code: string;
  name: string;
  type: "hardware" | "software";
  referenced: boolean;
};

export type ProjectDetailData = Project & {
  reportCount: number;
  members: readonly Member[];
  equipments: readonly Equipment[];
};
