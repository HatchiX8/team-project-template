"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SubmissionResult<T> =
  { status: "success"; value: T } | { status: "busy" };

/** 單一 hook 實例的提交鎖；失敗仍 reject，由使用端處理與顯示。 */
export function useSubmission() {
  const [isPending, setIsPending] = useState(false);
  const locked = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(
    async <T>(operation: () => Promise<T>): Promise<SubmissionResult<T>> => {
      if (locked.current) return { status: "busy" };
      locked.current = true;
      setIsPending(true);
      try {
        return { status: "success", value: await operation() };
      } finally {
        locked.current = false;
        if (mounted.current) setIsPending(false);
      }
    },
    [],
  );

  return { isPending, run };
}
