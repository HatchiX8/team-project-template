"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LuDownload, LuFile, LuImage } from "react-icons/lu";

import { useToast } from "@/lib/feedback/use-toast";

import { downloadReportAttachment } from "@/app/reports/[id]/_block/reportDetail/api/api";
import type { ReportAttachment } from "@/app/reports/[id]/_block/reportDetail/api/types";

/** 將取得的檔案以原始檔名交給瀏覽器下載。 */
function saveFile(blob: Blob, fileName: string) {
  const link = document.createElement("a");
  const fileUrl = URL.createObjectURL(blob);
  link.href = fileUrl;
  link.download = fileName;
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(fileUrl), 0);
  }
}

/** 附件清單；點擊檔名以 download-report-attachment 下載。 */
export function AttachmentList({ attachments }: { attachments: ReportAttachment[] }) {
  const t = useTranslations("reports");
  const toast = useToast();
  // 正在下載的附件 ID；同一附件下載中不重複送出。
  const [downloading, setDownloading] = useState<ReadonlySet<number>>(new Set());

  if (attachments.length === 0) return null;

  async function download(attachment: ReportAttachment) {
    if (downloading.has(attachment.id)) return;
    setDownloading((current) => new Set(current).add(attachment.id));
    try {
      const blob = await downloadReportAttachment(attachment.id, attachment.mimeType);
      // 檔名使用詳情回傳的原始檔名，與 Content-Disposition 相同。
      saveFile(blob, attachment.originalName);
    } catch (error) {
      toast.error(error);
    } finally {
      setDownloading((current) => {
        const next = new Set(current);
        next.delete(attachment.id);
        return next;
      });
    }
  }

  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {attachments.map((attachment) => {
        const Icon = attachment.mimeType.startsWith("image/") ? LuImage : LuFile;
        const busy = downloading.has(attachment.id);
        return (
          <li key={attachment.id} className="min-w-0">
            <button
              type="button"
              onClick={() => void download(attachment)}
              disabled={busy}
              aria-label={t("detail.attachmentDownload", { name: attachment.originalName })}
              className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg text-left text-sm hover:bg-subtle-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-wait disabled:opacity-60"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-600">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 grow truncate text-primary underline-offset-2 hover:underline">
                {attachment.originalName}
              </span>
              <LuDownload className="size-4 shrink-0 text-text-secondary" aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
