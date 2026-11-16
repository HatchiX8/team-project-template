"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

import { Toast } from "@/components/common/toast";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { dismissToast } from "@/store/feedback";
import type { ToastEntry } from "@/store/feedback";

function ToastItem({ entry }: { entry: ToastEntry }) {
  const dispatch = useAppDispatch();
  const t = useTranslations("feedback");

  useEffect(() => {
    if (entry.expiresAt === null) return;
    const timer = setTimeout(
      () => dispatch(dismissToast(entry.id)),
      Math.max(0, entry.expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [dispatch, entry.id, entry.expiresAt]);

  return (
    <Toast
      kind={entry.kind}
      message={entry.message}
      closeLabel={t("close")}
      onDismiss={() => dispatch(dismissToast(entry.id))}
    />
  );
}

export function ToastHost() {
  const toasts = useAppSelector((state) => state.feedback.toasts);
  const t = useTranslations("feedback");

  return (
    <div
      aria-label={t("notifications")}
      role="region"
      className="pointer-events-none fixed top-4 right-4 z-50 flex max-h-[calc(100dvh-2rem)] w-96 max-w-[calc(100%-2rem)] flex-col gap-3 overflow-y-auto"
    >
      {toasts.map((entry) => (
        <div key={entry.id} className="pointer-events-auto">
          <ToastItem entry={entry} />
        </div>
      ))}
    </div>
  );
}
