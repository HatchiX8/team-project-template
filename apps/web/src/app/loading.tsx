import { useTranslations } from "next-intl";

// 根路由的 Suspense 備援；僅代表路由內容載入，不接管各 API 的 loading 狀態。
export default function Loading() {
  const t = useTranslations("routeStatus.loading");

  return (
    <main className="bg-page text-text-primary">
      <section role="status" aria-live="polite" aria-atomic="true">
        <h1 className="text-3xl font-semibold text-primary">{t("title")}</h1>
        <p className="text-text-secondary">{t("description")}</p>
      </section>
    </main>
  );
}
