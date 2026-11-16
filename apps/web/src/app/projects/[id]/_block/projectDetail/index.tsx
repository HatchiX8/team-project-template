"use client";

import { canManage } from "@/app/projects/_data/project-access";
import { Card } from "@/app/projects/[id]/_block/projectDetail/comps/card";
import {
  ProjectForm,
  ProjectStatusBadge as Status,
  ProjectStatusDialog,
} from "@/features/project";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { http } from "@/lib/http";
import { projectPath } from "@/app/projects/_data/project-api";
import { useProjectWrite } from "@/features/project/use-project-write";
import { useTranslations } from "next-intl";
import { FiArrowLeft, FiPlus } from "react-icons/fi";
import { Button } from "@/components/common/button";
import { Table, type TableProps } from "@/components/common/table";
import { ProjectMembers } from "@/app/projects/[id]/_block/projectDetail/comps/project-members";
import { EquipmentDialog } from "@/app/projects/[id]/_block/projectDetail/comps/equipment-dialog";
import { AssignmentDialog } from "@/app/projects/[id]/_block/projectDetail/comps/assignment-dialog";
import { ProjectRemovalDialog } from "@/app/projects/[id]/_block/projectDetail/comps/project-removal-dialog";
import {
  dangerOutlineClass,
  linkClass,
  Notice,
  outlineClass,
} from "@/components/common/form-layout";
import { type Company, type Person, type Viewer } from "@/features/project";

import type {
  Equipment,
  ProjectDetailData,
} from "@/app/projects/[id]/_block/projectDetail/types";

type Dialog =
  | { kind: "equipment"; equipment?: Equipment }
  | { kind: "company" | "manager" | "toggle" }
  | { kind: "deleteEquipment"; equipment: Equipment };

export function ProjectDetail({
  project,
  companies = [],
  people = [],
  viewer,
  membersFeedback,
  equipmentFeedback,
  reload,
}: {
  project?: ProjectDetailData;
  companies?: readonly Company[];
  people?: readonly Person[];
  viewer?: Viewer;
  membersFeedback?: ReactNode;
  equipmentFeedback?: ReactNode;
  reload: (section: "main" | "members" | "equipment") => void;
}) {
  const router = useRouter();
  const write = useProjectWrite();
  const t = useTranslations("projects");
  const tc = useTranslations("common");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const isAdmin = !viewer || viewer.role === "admin";
  const canChangeCompany = isAdmin && project?.reportCount === 0;
  const path = project ? projectPath(project.id) : "";
  function finish(section: "main" | "equipment") {
    setDialog(null);
    reload(section);
  }
  const stopped = project?.status === "disabled";
  const columns: TableProps<Equipment>["columns"] = [
    {
      key: "code",
      header: t("equipment.code"),
      render: (item) => (
        <code className="rounded bg-subtle px-2 py-1">{item.code}</code>
      ),
    },
    {
      key: "name",
      header: t("equipment.name"),
      className: "max-w-72 wrap-break-word",
      render: (item) => item.name,
    },
    {
      key: "type",
      header: t("equipment.type"),
      render: (item) => (
        <span className="rounded-full bg-info-bg px-3 py-1 text-xs font-medium text-info">
          {t(`equipment.${item.type}`)}
        </span>
      ),
    },
    {
      key: "actions",
      header: t("fields.actions"),
      render: (item) => (
        <div className="flex gap-2">
          <button
            type="button"
            className={linkClass}
            onClick={() => setDialog({ kind: "equipment", equipment: item })}
          >
            {t("edit")}
          </button>
          <button
            type="button"
            className={dangerOutlineClass}
            onClick={() =>
              setDialog({ kind: "deleteEquipment", equipment: item })
            }
          >
            {t("delete")}
          </button>
        </div>
      ),
    },
  ];

  if (
    (viewer && viewer.role !== "admin" && viewer.role !== "manager") ||
    (project && !canManage(project, viewer))
  )
    return <p role="alert">{t("noAccess")}</p>;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Link href="/projects" className={`${linkClass} w-fit`}>
        <FiArrowLeft aria-hidden="true" />
        {t("backToList")}
      </Link>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="m-0 text-[28px] leading-9 font-bold text-primary-900">
            {project?.name ?? t("detailTitle")}
          </h1>
          {project && <Status status={project.status} />}
        </div>
        <p className="m-0 text-sm text-text-secondary">
          {project
            ? t("detailSummary", {
                code: project.code,
                company: project.companyName,
                reports: project.reportCount,
              })
            : t("noProject")}
        </p>
      </div>
      {stopped && <Notice>{t("projectStopped")}</Notice>}
      <Card title={t("basicTitle")}>
        <ProjectForm
          key={project?.id ?? "empty"}
          project={project}
          onSave={
            project &&
            (async ({ name, startDate, endDate, description }) => {
              const changes = {
                ...(name !== project.name && { name }),
                ...(startDate !== project.startDate && { startDate }),
                ...(endDate !== project.endDate && {
                  endDate: endDate || null,
                }),
                ...(description.trim() !== project.description && {
                  description,
                }),
              };
              if (!Object.keys(changes).length) return;
              await http.patch(path, changes);
              finish("main");
            })
          }
          mode="edit"
          viewer={viewer}
        />
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-divider pt-5">
          <div className="flex flex-col gap-2">
            <span className="text-sm text-text-secondary">
              {t("fields.company")}
            </span>
            <span className="font-medium">
              {project?.companyName ?? tc("emptyValue")}
            </span>
            <p className="m-0 text-sm text-text-secondary">
              {t(isAdmin ? "changeCompanyHint" : "companyAdminOnly")}
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              className={outlineClass}
              disabled={!canChangeCompany || !companies.length}
              onClick={() => setDialog({ kind: "company" })}
            >
              {t("changeCompany")}
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-divider pt-5">
          <div className="flex flex-col gap-1">
            <span className="font-semibold">{t("fields.manager")}</span>
            <span>{project?.managerName ?? tc("emptyValue")}</span>
            <p className="m-0 text-sm text-text-secondary">
              {t("managerHint")}
            </p>
          </div>
          <button
            type="button"
            className={outlineClass}
            disabled={
              !project || !people.some((person) => person.role === "manager")
            }
            onClick={() => setDialog({ kind: "manager" })}
          >
            {t("changeManager")}
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-5">
          <p className="m-0 text-sm text-text-secondary">{t("statusHint")}</p>
          <Button
            disabled={!project}
            variant={stopped ? "primary" : "danger"}
            onClick={() => setDialog({ kind: "toggle" })}
          >
            {t(stopped ? "enableProject" : "disableProject")}
          </Button>
        </div>
      </Card>
      {membersFeedback ?? (
        <ProjectMembers
          project={project}
          people={people}
          onSaved={() => reload("members")}
        />
      )}
      {equipmentFeedback ?? (
        <Card title={t("equipmentTitle")}>
          <p className="m-0 text-sm text-text-secondary">
            {t("equipmentHint")}
          </p>
          <Table
            columns={columns}
            data={project?.equipments ?? []}
            getRowKey={(equipment) => equipment.id}
            caption={t("equipmentTitle")}
            emptyMessage={t("noEquipment")}
            tableClassName="min-w-160"
          />
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              className={outlineClass}
              disabled={!project || stopped}
              onClick={() => setDialog({ kind: "equipment" })}
            >
              <FiPlus aria-hidden="true" />
              {t("addEquipment")}
            </button>
            <p className="m-0 text-sm text-text-secondary">
              {t(stopped ? "equipmentStopped" : "equipmentReferenced")}
            </p>
          </div>
        </Card>
      )}
      {project && dialog?.kind === "equipment" && (
        <EquipmentDialog
          project={project}
          equipment={dialog.equipment}
          onSave={async (input) => {
            const equipment = dialog.equipment;
            if (equipment) {
              const changes = {
                ...(input.name !== equipment.name && { name: input.name }),
                ...(input.code !== equipment.code && { code: input.code }),
                ...(input.type !== equipment.type && { type: input.type }),
              };
              if (Object.keys(changes).length)
                await http.patch(path + "/equipments/" + equipment.id, changes);
            } else await http.post(path + "/equipments", input);
            finish("equipment");
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {project &&
        (dialog?.kind === "company" || dialog?.kind === "manager") && (
          <AssignmentDialog
            kind={dialog.kind}
            project={project}
            companies={companies}
            people={people}
            onSave={async (id) => {
              const kind = dialog.kind;
              await http.patch(
                path + "/" + kind,
                kind === "company" ? { companyId: id } : { managerUserId: id },
              );
              if (kind === "manager" && !isAdmin && id !== viewer?.id)
                router.replace("/projects");
              else finish("main");
            }}
            onClose={() => setDialog(null)}
          />
        )}
      {project && dialog?.kind === "toggle" && (
        <ProjectStatusDialog
          project={project}
          pending={write.pending}
          error={write.error}
          onConfirm={() =>
            void write.run(async () => {
              await http.patch(path + "/status", {
                status: stopped ? "active" : "disabled",
              });
              finish("main");
            })
          }
          onClose={() => setDialog(null)}
        />
      )}
      {project && dialog?.kind === "deleteEquipment" && (
        <ProjectRemovalDialog
          kind="deleteEquipment"
          equipment={dialog.equipment}
          onConfirm={async () => {
            await http.delete(path + "/equipments/" + dialog.equipment.id);
            finish("equipment");
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
