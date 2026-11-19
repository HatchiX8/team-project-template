import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function HomePage() {
  const t = await getTranslations("home");
  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl space-y-6 px-8 py-10 mobile:px-4">
      <p className="text-sm font-semibold tracking-widest text-primary">
        {t("eyebrow")}
      </p>
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p className="text-text-secondary">{t("ready")}</p>
      <nav aria-label={t("navigation")} className="flex flex-wrap gap-5">
        <Link href="/examples" className="text-primary underline">
          {t("examples")}
        </Link>
        <Link href="/maintenance" className="text-primary underline">
          {t("maintenance")}
        </Link>
      </nav>
    </main>
  );
}
