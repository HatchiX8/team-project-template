"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/common/button";
import { FormDialog } from "@/components/common/form-layout";
import type { Project } from "@/features/project/types";

export function ProjectStatusDialog({
  project,
  onClose,
  onConfirm,
  pending = false,
  error,
}: {
  project: Pick<Project, "name" | "status" | "companyStatus">;
  onClose: () => void;
  onConfirm?: () => void;
  pending?: boolean;
  error?: string;
}) {
  const t = useTranslations("projects");
  const enabling = project.status === "disabled";
  const blocked = enabling && project.companyStatus !== "active";
  return (
    <FormDialog
      title={t(enabling ? "confirm.enableTitle" : "confirm.disableTitle", {
        name: project.name,
      })}
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <p>
        {t(
          blocked
            ? "companyInactive"
            : enabling
              ? "confirm.enableDescription"
              : "confirm.disableDescription",
        )}
      </p>
      {error && <p role="alert">{error}</p>}
      <Button
        disabled={!onConfirm || blocked || pending}
        variant={enabling ? "primary" : "danger"}
        onClick={onConfirm}
      >
        {t(enabling ? "enableProject" : "confirm.disableAction")}
      </Button>
    </FormDialog>
  );
}
