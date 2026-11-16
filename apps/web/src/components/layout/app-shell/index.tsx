"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { Header } from "@/components/layout/header";
import { Menu } from "@/components/layout/menu";
import { canViewAnalytics } from "@/config/auth";
import { menuItems } from "@/config/menu";
import { useAppSelector } from "@/store/hooks";

type AppShellProps = Readonly<{
  children: ReactNode;
  onLogout?: () => void;
}>;

export function AppShell({ children, onLogout }: AppShellProps) {
  const pathname = usePathname();
  const t = useTranslations("layout");
  const user = useAppSelector((state) => state.auth.user);
  const pictureUrl = useAppSelector((state) => state.auth.pictureUrl);

  // 僅切換外框；頁面仍由 App Router 決定並透過 children 傳入。
  if (!user) {
    return children;
  }

  return (
    <div className="group/app-shell flex min-h-dvh flex-col bg-page text-text-primary">
      {/* 依實際渲染的狀態頁隱藏外框，不依網址猜測，也不等待 Effect 更新狀態。 */}
      <div className="contents group-has-data-standalone-page/app-shell:hidden">
        <a
          href="#page-content"
          className="rounded-md bg-primary px-4 py-3 text-white not-focus:sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
        >
          {t("skipToContent")}
        </a>
        {/* 未讀數仍為原型示範資料，後續由通知資料取代。 */}
        <Header
          key={pathname}
          title={t("title")}
          account={{
            name: user.name,
            companyName: user.companyName,
            roleLabel: t.has(`header.roles.${user.roleId}`)
              ? t(`header.roles.${user.roleId}`)
              : "",
            pictureUrl: pictureUrl ?? undefined,
          }}
          unreadCount={3}
          onLogout={onLogout}
          labels={{
            language: t("header.language"),
            notifications: t("header.notifications", { count: 3 }),
            accountMenu: t("header.accountMenu"),
            profile: t("header.profile"),
            logout: t("header.logout"),
          }}
        />
      </div>
      <div className="flex flex-1 items-stretch max-md:flex-col">
        <div className="contents group-has-data-standalone-page/app-shell:hidden">
          <Menu
            label={t("menu")}
            items={menuItems
              .filter(
                ({ id }) => id !== "analytics" || canViewAnalytics(user.roleId),
              )
              .map(({ id, href, icon: Icon, paths }) => ({
                id,
                href,
                label: t(`items.${id}`),
                icon: <Icon className="size-5" />,
                active: paths.some(
                  (path) =>
                    pathname === path || pathname.startsWith(`${path}/`),
                ),
              }))}
          />
        </div>
        <div
          id="page-content"
          tabIndex={-1}
          className="min-w-0 flex-1 p-8 outline-none max-xl:p-6 max-md:p-4 group-has-data-standalone-page/app-shell:p-0"
        >
          {children}
        </div>
      </div>
    </div>
  );
}
