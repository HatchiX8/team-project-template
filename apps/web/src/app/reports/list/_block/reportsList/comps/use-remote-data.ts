"use client";

import { useCallback, useEffect, useState } from "react";

import { HttpError } from "@/lib/http";

type Settled<T> =
  | { load: unknown; token: number; status: "success"; data: T }
  | { load: unknown; token: number; status: "error"; error: unknown };

/**
 * 依 `load` 取得後端資料；`load` 改變（篩選條件變動）或呼叫 `reload` 時重新查詢，並取消上一筆請求。
 * `load` 須由使用端以 useCallback 依查詢條件建立。
 */
export function useRemoteData<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [token, setToken] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => setSettled({ load, token, status: "success", data }),
      (error: unknown) => {
        if (error instanceof HttpError && error.kind === "canceled") return;
        setSettled({ load, token, status: "error", error });
      },
    );
    return () => controller.abort();
  }, [load, token]);

  const reload = useCallback(() => setToken((value) => value + 1), []);
  // 結果對應的是目前的查詢條件才算完成；條件變動後到新結果回來前都是載入中。
  const current =
    settled && settled.load === load && settled.token === token
      ? settled
      : null;

  return {
    isLoading: current === null,
    data: current?.status === "success" ? current.data : undefined,
    error: current?.status === "error" ? current.error : undefined,
    reload,
  };
}
