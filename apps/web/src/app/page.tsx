import { getTranslations } from "next-intl/server";
import { LuFileText, LuPlus } from "react-icons/lu";
import { DateInput, SelectInput, TextInput } from "@/components/common/input";
import { Button } from "@/components/common/button";

export default async function HomePage() {
  const t = await getTranslations("home");

  return (
    <main className="block min-h-0 space-y-8 bg-page p-0 text-text-primary">
      <section className="w-full max-w-5xl">
        <p className="text-sm font-semibold tracking-widest text-primary">
          {t("eyebrow")}
        </p>
        <h1 className="mt-3 mb-2 text-3xl font-semibold">{t("title")}</h1>
        <p className="text-text-secondary">{t("ready")}</p>
      </section>
      <section
        aria-labelledby="button-preview-title"
        className="w-full max-w-5xl rounded-2xl border border-border bg-surface p-8 max-md:p-5"
      >
        <h2 id="button-preview-title" className="text-2xl font-semibold">
          {t("buttonPreview.title")}
        </h2>
        <p className="mt-2 text-text-secondary">
          {t("buttonPreview.description")}
        </p>

        <div className="mt-8 grid grid-cols-[280px_1fr] gap-8 max-md:grid-cols-1">
          <div className="rounded-xl bg-ivory p-4">
            <p className="mb-5 text-sm text-text-secondary">
              {t("buttonPreview.sidebar")}
            </p>
            <Button
              icon={<LuFileText />}
              className="w-full justify-start gap-5"
            >
              {t("buttonPreview.item")}
            </Button>
          </div>
          <div className="flex flex-col items-start gap-5">
            <p className="text-sm text-text-secondary">
              {t("buttonPreview.actions")}
            </p>
            <div className="flex flex-wrap gap-4">
              <Button icon={<LuPlus />}>{t("buttonPreview.create")}</Button>
              <Button>{t("buttonPreview.save")}</Button>
              <Button disabled>{t("buttonPreview.disabled")}</Button>
            </div>
            <p className="text-sm text-text-secondary">
              {t("buttonPreview.hint")}
            </p>
          </div>
        </div>

        <section className="flex w-full max-w-5xl flex-col gap-4 rounded-2xl border border-border bg-surface p-8">
          <TextInput placeholder="一般狀態" />
          <TextInput defaultValue="錯誤狀態" aria-invalid />
          <TextInput defaultValue="停用狀態" disabled />

          <SelectInput defaultValue="b" aria-label="下拉選單">
            <option value="a">選項 A</option>
            <option value="b">選項 B</option>
          </SelectInput>

          <DateInput defaultValue="2026-11-02" aria-label="日期" />
          <DateInput aria-label="停用日期" disabled />
        </section>
      </section>
    </main>
  );
}
