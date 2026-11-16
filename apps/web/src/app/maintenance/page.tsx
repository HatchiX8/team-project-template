import { getTranslations } from "next-intl/server";

import MaintenancePanel from "@/app/maintenance/_block/maintenancePanel";

export default async function MaintenancePage() {
  const t = await getTranslations("maintenance");

  return (
    <main className="flex min-h-0 flex-col items-stretch gap-5 p-0">
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-[28px] leading-9 font-bold text-primary-900">
          {t("title")}
        </h1>
        <p className="m-0 text-sm leading-5 text-text-secondary">
          {t("description")}
        </p>
      </div>
      <MaintenancePanel />
    </main>
  );
}
