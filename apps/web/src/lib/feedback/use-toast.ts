"use client";

import { useTranslations } from "next-intl";

import { toHttpError } from "@/lib/http/error";
import { getErrorMessage } from "@/lib/i18n/error-message";
import { useAppDispatch } from "@/store/hooks";
import { addToast, dismissToast } from "@/store/feedback";

/** 僅由頁面／Feature 明確呼叫；不在 HTTP interceptor 自動提示。 */
export function useToast() {
  const dispatch = useAppDispatch();
  const t = useTranslations("error");

  return {
    success(message: string): string {
      const action = addToast("success", message);
      dispatch(action);
      return action.payload.id;
    },
    error(reason: unknown): string | undefined {
      const error = toHttpError(reason);
      if (error.kind === "canceled") return;
      const action = addToast("error", getErrorMessage(t, error.code));
      dispatch(action);
      return action.payload.id;
    },
    dismiss(id: string): void {
      dispatch(dismissToast(id));
    },
  };
}
