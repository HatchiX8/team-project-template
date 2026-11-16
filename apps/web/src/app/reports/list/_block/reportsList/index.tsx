"use client";

import { useTranslations } from "next-intl";
import { LuLock } from "react-icons/lu";

import { useAppSelector } from "@/store/hooks";

import { CustomerList } from "@/app/reports/list/_block/reportsList/comps/customer-list";
import {
  StaffList,
  type StaffRole,
} from "@/app/reports/list/_block/reportsList/comps/staff-list";

const staffRoles = new Set<string>(["handler", "manager", "admin"]);

function isStaffRole(roleId: string): roleId is StaffRole {
  return staffRoles.has(roleId);
}

export default function ReportsList() {
  const t = useTranslations("reports");
  // 角色只決定顯示哪種列表；實際可見範圍與權限以後端為準。
  const roleId = useAppSelector((state) => state.auth.user?.roleId);

  if (!roleId) return null;

  if (roleId === "user") {
    return (
      <div className="flex min-w-0 flex-col gap-5">
        <CustomerList />
      </div>
    );
  }

  if (isStaffRole(roleId)) {
    return (
      <div className="flex min-w-0 flex-col gap-5">
        <StaffList role={roleId} />
      </div>
    );
  }

  // analyst 與其他沒有回報單查看權限的角色。
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-col items-center gap-3 rounded-xl border border-divider bg-surface px-6 py-12 text-center shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)]">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary-100 text-subtle-text">
          <LuLock className="size-6" aria-hidden="true" />
        </span>
        <h1 className="m-0 text-xl leading-7 font-bold text-primary-900">
          {t("list.noAccessTitle")}
        </h1>
        <p className="m-0 max-w-90 text-sm leading-5 text-text-secondary">
          {t("list.noAccessDescription")}
        </p>
      </div>
    </div>
  );
}
