"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/common/button";
import {
  listTemplateItems,
  type TemplateItem,
} from "@/features/module-template/api";
import { TemplateList } from "@/features/module-template/comps";

type Result = {
  revision: number;
  items?: readonly TemplateItem[];
  failed?: boolean;
};

/** 可複製的 Feature 範例；資料與狀態只屬於這個實例。 */
export function ModuleTemplate() {
  const t = useTranslations("moduleTemplate");
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Result>();
  const current = result?.revision === revision ? result : undefined;
  useEffect(() => {
    let active = true;
    void listTemplateItems().then(
      (items) => {
        if (active) setResult({ revision, items });
      },
      () => {
        if (active) setResult({ revision, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [revision]);
  return (
    <section
      aria-labelledby="module-template-title"
      className="space-y-4 rounded-2xl border border-border bg-surface p-8 mobile:p-4"
    >
      <h2 id="module-template-title" className="text-2xl font-semibold">
        {t("title")}
      </h2>
      <p className="text-text-secondary">{t("notice")}</p>
      {!current ? (
        <p role="status">{t("loading")}</p>
      ) : current.failed ? (
        <p role="alert">{t("failed")}</p>
      ) : (
        <TemplateList
          items={(current.items ?? []).map((item) => ({
            id: item.id,
            label: t("items." + item.labelKey),
          }))}
        />
      )}
      <Button
        disabled={!current}
        onClick={() => setRevision((value) => value + 1)}
      >
        {t("reload")}
      </Button>
    </section>
  );
}
