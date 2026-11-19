import Link from "next/link";
import { ModuleTemplate } from "@/features/module-template";
import { getTranslations } from "next-intl/server";
import { LuFileText, LuPlus } from "react-icons/lu";
import { DateInput, SelectInput, TextInput } from "@/components/common/input";
import { Button } from "@/components/common/button";

export default async function ExamplesPage() {
  const t = await getTranslations("examples");

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl space-y-8 px-8 py-10 mobile:px-4">
      <Link href="/" className="text-primary underline">
        {t("back")}
      </Link>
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

        <div className="mt-8 grid grid-cols-[17.5rem_1fr] gap-8 max-md:grid-cols-1">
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
          <TextInput
            aria-label={t("inputs.normal")}
            placeholder={t("inputs.normal")}
          />
          <TextInput
            aria-label={t("inputs.invalid")}
            defaultValue={t("inputs.invalid")}
            aria-invalid
          />
          <TextInput
            aria-label={t("inputs.disabled")}
            defaultValue={t("inputs.disabled")}
            disabled
          />

          <SelectInput defaultValue="b" aria-label={t("inputs.select")}>
            <option value="a">{t("inputs.optionA")}</option>
            <option value="b">{t("inputs.optionB")}</option>
          </SelectInput>

          <DateInput defaultValue="2026-11-02" aria-label={t("inputs.date")} />
          <DateInput aria-label={t("inputs.disabledDate")} disabled />
        </section>
      </section>
      <ModuleTemplate />
    </main>
  );
}
