import { useTranslations } from "next-intl";

import { type ReportStatus } from "@/config/reportStatus";
import { stageOrder } from "@/app/reports/[id]/_block/reportDetail/comps/preview-data";

export function ProgressSteps({
  stage,
  times,
  descriptions,
}: {
  stage: ReportStatus;
  times: readonly [string, string, string];
  descriptions: readonly [string, string, string];
}) {
  const t = useTranslations("reports");
  const idx = stageOrder.indexOf(stage);

  return (
    <ol className="m-0 flex list-none gap-2 p-0">
      {stageOrder.map((label, index) => {
        const reached = index <= idx;
        const done = index < idx || (index === idx && index === 2);
        const current = index === idx && !done;
        return (
          <li key={label} className="flex min-w-0 grow basis-0 flex-col gap-2.5">
            <span
              aria-hidden="true"
              className={`h-1 rounded-sm ${reached ? "bg-primary" : "bg-primary-100"}`}
            />
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  done
                    ? "bg-primary text-surface"
                    : current
                      ? "border-2 border-primary bg-surface text-primary"
                      : "bg-primary-100 text-text-secondary"
                }`}
              >
                {done ? "✓" : index + 1}
              </span>
              <span
                className={`text-sm leading-5 mobile:text-xs ${
                  current || done ? "font-bold" : "font-medium"
                } ${reached ? "text-subtle-text" : "text-text-secondary"}`}
              >
                {t(`status.${label}`)}
              </span>
            </span>
            <span className="text-xs leading-4 text-text-secondary">
              {reached ? times[index] : t("detail.stepPending")}
            </span>
            <span className="text-xs leading-4 text-text-secondary">
              {reached ? descriptions[index] : ""}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
