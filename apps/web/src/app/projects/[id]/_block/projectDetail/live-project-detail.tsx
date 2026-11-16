"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ProjectDetail } from "@/app/projects/[id]/_block/projectDetail";
import * as api from "@/app/projects/_data/project-api";
import { useAppSelector } from "@/store/hooks";
import type { Viewer } from "@/features/project";

function useRead<T>(read: (signal: AbortSignal) => Promise<T>) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<{ version: number; data: T | null }>();
  useEffect(() => {
    const controller = new AbortController();
    void read(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ version, data });
      },
      () => {
        if (!controller.signal.aborted) setResult({ version, data: null });
      },
    );
    return () => controller.abort();
  }, [read, version]);
  return {
    data: result?.version === version ? result.data : undefined,
    reload: () => setVersion((current) => current + 1),
  };
}

export function LiveProjectDetail({ id }: { id: string }) {
  const user = useAppSelector((state) => state.auth.user);
  const t = useTranslations("projects");
  const viewer: Viewer | undefined =
    user && (user.roleId === "admin" || user.roleId === "manager")
      ? { id: user.id, name: user.name, role: user.roleId }
      : undefined;
  if (!viewer) return <p role="alert">{t("noAccess")}</p>;
  return (
    <DetailForViewer key={viewer.id + viewer.role} id={id} viewer={viewer} />
  );
}

function DetailForViewer({ id, viewer }: { id: string; viewer: Viewer }) {
  const main = useRead(
    useCallback((signal) => api.getProject(id, signal), [id]),
  );
  const members = useRead(
    useCallback((signal) => api.listMembers(id, signal), [id]),
  );
  const equipment = useRead(
    useCallback((signal) => api.listEquipments(id, signal), [id]),
  );
  const options = useRead(
    useCallback(
      (signal) =>
        Promise.all([
          api.companyOptions(signal),
          api.userOptions("manager", signal),
          api.userOptions("member", signal),
        ]),
      [],
    ),
  );
  const [written, setWritten] = useState<string>();
  function reload(section: "main" | "members" | "equipment") {
    setWritten(section);
    if (section === "main") main.reload();
    else if (section === "members") members.reload();
    else equipment.reload();
  }

  function feedback(section: string, value: unknown, retry: () => void) {
    if (value === undefined) return <p role="status">載入資料中…</p>;
    if (value === null)
      return (
        <p role="alert">
          {written === section
            ? "操作成功，但資料更新失敗。"
            : "無法載入資料。"}{" "}
          <button type="button" onClick={retry}>
            重試
          </button>
        </p>
      );
    return null;
  }
  if (!main.data) return feedback("main", main.data, main.reload);
  return (
    <>
      {feedback("options", options.data, options.reload)}
      <ProjectDetail
        project={{
          ...main.data,
          members: members.data ?? [],
          equipments: equipment.data ?? [],
        }}
        companies={options.data?.[0]}
        people={[...(options.data?.[1] ?? []), ...(options.data?.[2] ?? [])]}
        viewer={viewer}
        membersFeedback={feedback("members", members.data, members.reload)}
        equipmentFeedback={feedback(
          "equipment",
          equipment.data,
          equipment.reload,
        )}
        reload={reload}
      />
    </>
  );
}
