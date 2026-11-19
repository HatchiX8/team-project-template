"use client";

import { useTranslations } from "next-intl";

type RouteErrorProps = Readonly<{
  error: unknown;
  reset: () => void;
  retry: () => void;
}>;

// 此邊界位於 Root Layout 內，可使用既有 Provider；不涵蓋根 Layout 本身。
// 不顯示原始 error.message／stack，避免將內部錯誤細節呈現在畫面上。
export default function RouteError({ retry }: RouteErrorProps) {
  const t = useTranslations("routeStatus.error");

  return (
    <main
      data-standalone-page
      className="grid min-h-screen place-items-center bg-page p-8 text-text-primary mobile:p-4"
    >
      <section
        className="w-full max-w-2xl space-y-4"
        aria-labelledby="route-error-title"
      >
        <div role="alert">
          <h1
            id="route-error-title"
            className="text-3xl font-semibold text-primary"
          >
            {t("title")}
          </h1>
          <p className="text-text-secondary">{t("description")}</p>
        </div>
        {/* Next.js retry 重新取得並渲染此邊界內的內容，不直接重送業務 API。 */}
        <button
          type="button"
          onClick={retry}
          className="mt-4 rounded-md bg-primary px-5 py-3 font-semibold text-surface hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t("retry")}
        </button>
      </section>
    </main>
  );
}
