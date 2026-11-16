import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import "@/config/globals.css";

import { AppShell } from "@/components/layout/app-shell";
import { StoreProvider } from "@/store/provider";
import { ToastHost } from "@/components/layout/toast-host";

export const metadata: Metadata = {
  title: "replace-me-team-project",
  description: "Team monorepo project template",
};

type RootLayoutProps = Readonly<{
  children: ReactNode;
}>;

export default async function RootLayout({ children }: RootLayoutProps) {
  const locale = await getLocale();

  return (
    <html lang={locale}>
      <body className="bg-page text-text-primary">
        {/* 從 Server 設定繼承 locale 與 messages，供 Client Component 使用。 */}
        <NextIntlClientProvider>
          <StoreProvider>
            <AppShell>{children}</AppShell>
            <ToastHost />
          </StoreProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
