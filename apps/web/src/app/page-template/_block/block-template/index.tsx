import { getTranslations } from "next-intl/server";
import { getBlockSummary } from "@/app/page-template/_block/block-template/api";
import { BlockSummaryView } from "@/app/page-template/_block/block-template/comps";

/** 可複製的 Server Block，依決策不掛入空白 page-template 路由。 */
export async function BlockTemplate() {
  const t = await getTranslations("blockTemplate");
  const summary = await getBlockSummary();
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-8 mobile:p-4">
      <h2 className="text-2xl font-semibold">{t("title")}</h2>
      <p>{t("notice")}</p>
      <BlockSummaryView label={t("summary", { count: summary.itemCount })} />
    </section>
  );
}
