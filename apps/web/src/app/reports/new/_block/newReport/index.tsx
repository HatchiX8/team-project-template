"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { LuArrowLeft, LuFile, LuImage, LuUpload, LuVideo, LuX } from "react-icons/lu";

import { SelectInput } from "@/components/common/input";
import { SubmitButton } from "@/components/common/submit-button";
import { canCreateReport } from "@/config/auth";
import { useSubmission } from "@/lib/feedback/use-submission";
import { useToast } from "@/lib/feedback/use-toast";
import { HttpError } from "@/lib/http";
import { toHttpError } from "@/lib/http/error";
import { getErrorMessage } from "@/lib/i18n/error-message";
import { useAppSelector } from "@/store/hooks";

import {
  createErrorReport,
  listReportEquipmentOptions,
  listReportProjectOptions,
} from "@/app/reports/new/_block/newReport/api/api";
import type {
  ReportEquipmentOption,
  ReportProjectOption,
} from "@/app/reports/new/_block/newReport/api/types";
import type { PreviewFile } from "@/app/reports/new/_block/newReport/comps/preview-data";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

const outlineClass =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-md border border-input-border bg-surface px-6 py-3 text-base leading-6 font-semibold text-text-primary hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring";

const textareaClass =
  "w-full min-w-0 resize-y rounded-md border border-input-border bg-surface px-4 py-3 text-base leading-6 text-text-primary placeholder:text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring aria-invalid:border-danger aria-invalid:shadow-[inset_0_0_0_1px_var(--color-danger)]";

// 依 docs/modules/errorReports/data-rules.md 的允許副檔名；送出時仍由後端驗證。
const attachmentAccept =
  ".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov,.xls,.xlsx,.pdf,.txt,.doc,.docx,.sql,.ppt,.pptx";

/** 一次查詢的結果；`key` 記錄查詢條件，條件改變後到新結果回來前視為載入中。 */
type Loaded<T> =
  | { key: string; status: "success"; data: T }
  | { key: string; status: "error"; error: unknown };

function isCanceled(error: unknown) {
  return error instanceof HttpError && error.kind === "canceled";
}
function fileKind(file: File): PreviewFile["kind"] {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  return "file";
}

function formatSize(size: number) {
  return size >= 1048576
    ? `${(size / 1048576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(size / 1024))} KB`;
}

export default function NewReport() {
  const router = useRouter();
  // 依登入者的系統角色控制頁面；權限仍以後端為準（routing.md「依角色控制頁面」）。
  const roleId = useAppSelector((state) => state.auth.user?.roleId);
  const allowed = roleId !== undefined && canCreateReport(roleId);

  // 沒有權限的角色直接輸入網址時導回首頁，由首頁依角色導向。
  useEffect(() => {
    if (roleId !== undefined && !allowed) router.replace("/");
  }, [roleId, allowed, router]);

  if (!allowed) return null;
  return <NewReportForm isAdmin={roleId === "admin"} />;
}

function NewReportForm({ isAdmin }: { isAdmin: boolean }) {
  const t = useTranslations("reports");
  const tFeedback = useTranslations("feedback");
  const te = useTranslations("error");
  const toast = useToast();
  const router = useRouter();
  const { isPending, run } = useSubmission();
  const [projectId, setProjectId] = useState("");
  const [equipmentId, setEquipmentId] = useState("");
  const [projectResult, setProjectResult] =
    useState<Loaded<ReportProjectOption[]> | null>(null);
  const [equipmentResult, setEquipmentResult] =
    useState<Loaded<ReportEquipmentOption[]> | null>(null);
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<PreviewFile[]>([]);
  const [notice, setNotice] = useState("");
  const [previewIndex, setPreviewIndex] = useState(-1);
  const [errors, setErrors] = useState<{
    project?: boolean;
    equipment?: boolean;
    content?: boolean;
  }>({});

  // 每次進入頁面都重新取得可選專案；可見範圍由後端依登入者決定。
  useEffect(() => {
    const controller = new AbortController();
    listReportProjectOptions(controller.signal).then(
      (data) => setProjectResult({ key: "", status: "success", data }),
      (error: unknown) => {
        if (!isCanceled(error))
          setProjectResult({ key: "", status: "error", error });
      },
    );
    return () => controller.abort();
  }, []);

  // 選定專案後取得該專案設備；切換專案時取消上一筆請求。
  useEffect(() => {
    if (!projectId) return;
    const controller = new AbortController();
    listReportEquipmentOptions(projectId, controller.signal).then(
      (data) => setEquipmentResult({ key: projectId, status: "success", data }),
      (error: unknown) => {
        if (!isCanceled(error))
          setEquipmentResult({ key: projectId, status: "error", error });
      },
    );
    return () => controller.abort();
  }, [projectId]);

  const projects =
    projectResult?.status === "success" ? projectResult.data : [];
  const projectsLoading = projectResult === null;
  const projectsError =
    projectResult?.status === "error" ? projectResult.error : undefined;
  const showCompany = new Set(projects.map((item) => item.companyName)).size > 1;
  const current = projects.find((item) => item.id === projectId);

  const equipmentState =
    projectId && equipmentResult?.key === projectId ? equipmentResult : null;
  const equipmentLoading = Boolean(projectId) && equipmentState === null;
  const equipmentError =
    equipmentState?.status === "error" ? equipmentState.error : undefined;
  const equipmentList =
    equipmentState?.status === "success" ? equipmentState.data : [];
  const equipmentEmpty =
    equipmentState?.status === "success" && equipmentList.length === 0;
  const isFull = files.length >= 5;
  const preview = files[previewIndex];

  const equipmentHint = equipmentEmpty
    ? t("new.equipmentEmptyHint")
    : t("new.equipmentHint");

  function loadErrorText(error: unknown) {
    return t("new.optionsLoadFailed", {
      message: getErrorMessage(te, toHttpError(error).code),
    });
  }

  function projectLabel(item: ReportProjectOption) {
    const company = showCompany ? `（${item.companyName}）` : "";
    const disabled = item.status === "disabled" ? t("new.disabledProject") : "";
    return `${item.code} ${item.name}${company}${disabled}`;
  }

  function pickFiles(list: FileList | null) {
    const picked = Array.from(list ?? []);
    const room = Math.max(0, 5 - files.length);
    const oversized = picked.filter((file) => file.size > 20 * 1048576);
    const accepted = picked
      .filter((file) => file.size <= 20 * 1048576)
      .slice(0, room)
      .map((file) => {
        const kind = fileKind(file);
        let url = "";
        if (kind === "image") {
          try {
            url = URL.createObjectURL(file);
          } catch {
            url = "";
          }
        }
        return { file, name: file.name, size: file.size, url, kind };
      });
    const overflow = picked.filter((file) => file.size <= 20 * 1048576).length - room;
    setFiles((currentFiles) => currentFiles.concat(accepted));
    if (oversized[0]) setNotice(t("new.oversize", { name: oversized[0].name }));
    else if (overflow > 0) setNotice(t("new.tooMany", { count: overflow }));
    else setNotice("");
  }

  function removeFile(index: number) {
    const target = files[index];
    if (target?.url) {
      try {
        URL.revokeObjectURL(target.url);
      } catch {
        /* preview URL cleanup is best-effort */
      }
    }
    setFiles(files.filter((_, itemIndex) => itemIndex !== index));
    setPreviewIndex(-1);
    setNotice("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      project: !projectId,
      equipment: !equipmentId,
      content: !content.trim(),
    };
    setErrors(nextErrors);
    if (nextErrors.project || nextErrors.equipment || nextErrors.content) return;

    const form = new FormData();
    form.append("projectId", projectId);
    form.append("equipmentId", equipmentId);
    form.append("content", content);
    files.forEach((item) => form.append("files", item.file));

    try {
      const result = await run(() => createErrorReport(form));
      if (result.status === "busy") return;
      toast.success(t("new.submitSuccess", { code: result.value.code }));
      router.push("/reports/list");
    } catch (error) {
      toast.error(error);
    }
  }

  return (
    <div className="flex min-w-0 flex-col items-center gap-6">
      <div className="flex w-full max-w-190 flex-col gap-3">
        <Link
          href="/reports/list"
          className={`inline-flex w-fit min-h-11 items-center gap-1.5 font-medium text-primary ${focusRing}`}
        >
          <LuArrowLeft className="size-4.5" aria-hidden="true" />
          {t("backToList")}
        </Link>
        <h1 className="m-0 text-[28px] leading-9 font-bold text-primary-900 mobile:text-[22px] mobile:leading-7">
          {t("new.title")}
        </h1>
        <p className="m-0 leading-6 text-text-secondary">{t("new.description")}</p>
        {isAdmin && (
          <div role="note" className="rounded-lg bg-warning-bg px-4 py-3 text-sm leading-5 text-warning">
            {t("new.adminNote")}
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="flex w-full max-w-190 flex-col gap-8 rounded-xl border border-divider bg-surface p-8 shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)] mobile:gap-7 mobile:p-5"
      >
        <FieldStep step={1} label={t("new.project")} htmlFor="new-report-project" required>
          <SelectInput
            id="new-report-project"
            value={projectId}
            disabled={projectsLoading || Boolean(projectsError)}
            aria-invalid={Boolean(errors.project)}
            onChange={(event) => {
              setProjectId(event.target.value);
              setEquipmentId("");
              setErrors((current) => ({ ...current, project: false }));
            }}
          >
            <option value="">
              {projectsLoading ? t("new.loadingOptions") : t("new.selectProject")}
            </option>
            {projects.map((item) => (
              <option key={item.id} value={item.id}>
                {projectLabel(item)}
              </option>
            ))}
          </SelectInput>
          {projectsError !== undefined && (
            <p className="m-0 text-sm text-danger">{loadErrorText(projectsError)}</p>
          )}
          {errors.project && (
            <p className="m-0 text-sm text-danger">{t("new.projectRequired")}</p>
          )}
        </FieldStep>

        <FieldStep step={2} label={t("new.equipment")} htmlFor="new-report-equipment" required>
          <SelectInput
            id="new-report-equipment"
            value={equipmentId}
            disabled={equipmentLoading || equipmentError !== undefined}
            aria-invalid={Boolean(errors.equipment)}
            onChange={(event) => {
              setEquipmentId(event.target.value);
              setErrors((current) => ({ ...current, equipment: false }));
            }}
          >
            <option value="">
              {!current
                ? t("new.selectProjectFirst")
                : equipmentLoading
                  ? t("new.loadingOptions")
                  : equipmentEmpty
                    ? t("new.noEquipment")
                    : t("new.selectEquipment")}
            </option>
            {equipmentList.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.code} {item.name}（{t(`type.${item.type}`)}）
              </option>
            ))}
          </SelectInput>
          <p className="m-0 text-sm leading-5 text-text-secondary">{equipmentHint}</p>
          {equipmentError !== undefined && (
            <p className="m-0 text-sm text-danger">{loadErrorText(equipmentError)}</p>
          )}
          {errors.equipment && (
            <p className="m-0 text-sm text-danger">{t("new.equipmentRequired")}</p>
          )}
        </FieldStep>

        <FieldStep step={3} label={t("new.content")} htmlFor="new-report-content" required>
          <textarea
            id="new-report-content"
            rows={6}
            maxLength={500}
            value={content}
            aria-invalid={Boolean(errors.content)}
            placeholder={t("new.contentPlaceholder")}
            onChange={(event) => {
              setContent(event.target.value);
              setErrors((current) => ({ ...current, content: false }));
            }}
            className={textareaClass}
          />
          <div className="text-right text-xs text-text-secondary">
            {content.length} / 500
          </div>
          {errors.content && (
            <p className="m-0 text-sm text-danger">{t("new.contentRequired")}</p>
          )}
        </FieldStep>

        <div className="flex gap-3.5">
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-100 text-[13px] font-bold text-subtle-text"
          >
            4
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex min-h-7 items-center justify-between gap-2">
              <span className="text-base font-semibold">
                {t("new.attachments")}
                <span className="font-normal text-text-secondary">
                  （{t("optional")}）
                </span>
              </span>
              <span className="text-sm text-text-secondary">
                {t("new.fileCount", { count: files.length })}
              </span>
            </div>
            <div className="relative rounded-xl">
              <input
                type="file"
                multiple
                accept={attachmentAccept}
                disabled={isFull}
                aria-label={t("new.uploadLabel")}
                onChange={(event) => {
                  pickFiles(event.target.files);
                  event.target.value = "";
                }}
                className="absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
              <div
                className={`flex w-full flex-col items-center gap-1.5 rounded-xl px-4 py-5 ${
                  isFull
                    ? "border-[1.5px] border-dashed border-border bg-primary-100 text-text-secondary"
                    : "border-[1.5px] border-dashed border-primary-600 bg-subtle text-subtle-text"
                }`}
              >
                <LuUpload className="size-6" aria-hidden="true" />
                <span className="font-semibold">
                  {isFull ? t("new.dropFullTitle") : t("new.dropTitle")}
                </span>
                <span className="text-sm">
                  {isFull ? t("new.dropFullHint") : t("new.dropHint")}
                </span>
              </div>
            </div>
            {notice && (
              <div role="status" className="rounded-lg bg-warning-bg px-3 py-2 text-sm text-warning">
                {notice}
              </div>
            )}
            <div role="list" aria-label={t("new.selectedFiles")} className="flex flex-col gap-2">
              {files.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  role="listitem"
                  className="flex min-h-18 items-center gap-3 rounded-xl border border-border bg-page px-2 py-2"
                >
                  <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-100 text-primary-600">
                    {file.kind === "image" && file.url ? (
                      <img src={file.url} alt="" className="size-full object-cover" />
                    ) : file.kind === "video" ? (
                      <LuVideo className="size-6.5" />
                    ) : file.kind === "file" ? (
                      <LuFile className="size-6.5" />
                    ) : (
                      <LuImage className="size-6.5" />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-sm font-medium">{file.name}</span>
                    <span className="text-xs text-text-secondary">
                      {formatSize(file.size)}
                    </span>
                  </span>
                  {file.kind === "image" && (
                    <button
                      type="button"
                      onClick={() => setPreviewIndex(index)}
                      aria-label={t("new.previewFile", { name: file.name })}
                      className={`min-h-12 shrink-0 px-4 font-semibold text-primary ${focusRing}`}
                    >
                      {t("new.preview")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    aria-label={t("new.removeFile", { name: file.name })}
                    className={`flex size-12 shrink-0 items-center justify-center rounded-md text-text-secondary hover:bg-subtle ${focusRing}`}
                  >
                    <LuX className="size-4.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-divider pt-6 mobile:flex-col-reverse">
          <Link href="/reports/list" className={`${outlineClass} mobile:w-full`}>
            {t("cancel")}
          </Link>
          <SubmitButton
            isPending={isPending}
            pendingLabel={tFeedback("pending")}
            className="mobile:w-full"
          >
            {t("new.submit")}
          </SubmitButton>
        </div>
      </form>

      {preview?.kind === "image" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(38,51,48,0.55)] p-4"
          onClick={() => setPreviewIndex(-1)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("new.previewTitle")}
            className="flex max-w-full flex-col gap-2.5 rounded-xl bg-surface p-3 shadow-[0_12px_32px_rgba(13,62,57,0.24)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pl-1">
              <span className="truncate text-sm font-medium">{preview.name}</span>
              <button
                type="button"
                aria-label={t("new.closePreview")}
                onClick={() => setPreviewIndex(-1)}
                className={`flex size-12 items-center justify-center rounded-md text-text-secondary ${focusRing}`}
              >
                <LuX className="size-5" />
              </button>
            </div>
            {preview.url ? (
              <img
                src={preview.url}
                alt={preview.name}
                className="block max-h-[70vh] max-w-full rounded-lg object-contain"
              />
            ) : (
              <div className="flex h-85 w-130 max-w-full flex-col items-center justify-center gap-3 rounded-lg bg-primary-100 p-4 text-center text-primary-600">
                <LuImage className="size-12" />
                <span className="text-sm text-text-secondary">{t("new.demoPreview")}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FieldStep({
  step,
  label,
  htmlFor,
  required,
  children,
}: {
  step: number;
  label: string;
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("reports");
  return (
    <div className="flex gap-3.5">
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-100 text-[13px] font-bold text-subtle-text"
      >
        {step}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <label
          htmlFor={htmlFor}
          className="flex min-h-7 items-center gap-2 text-base font-semibold"
        >
          {label}
          {required && (
            <span className="inline-flex h-5 items-center rounded-full bg-danger-bg px-2 text-xs font-medium text-danger">
              {t("required")}
            </span>
          )}
        </label>
        {children}
      </div>
    </div>
  );
}
