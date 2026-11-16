"use client";

import { useTranslations } from "next-intl";

export function ProjectStatusBadge({
  status,
}: {
  status: "active" | "disabled";
}) {
  const t = useTranslations("projects");
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${status === "active" ? "bg-success-bg text-success" : "bg-disabled-bg text-text-secondary"}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {t(`status.${status}`)}
    </span>
  );
}
