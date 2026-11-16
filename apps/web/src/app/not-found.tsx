import { getTranslations } from "next-intl/server";

// 根 not-found 同時處理未匹配網址，以及子路由呼叫 notFound() 的情況。
export default async function NotFound() {
  const t = await getTranslations("routeStatus.notFound");

  return (
    <main data-standalone-page className="bg-page text-text-primary">
      <section aria-labelledby="not-found-title">
        <h1 id="not-found-title" className="text-3xl font-semibold text-primary">
          {t("title")}
        </h1>
        <p className="text-text-secondary">{t("description")}</p>
      </section>
    </main>
  );
}
