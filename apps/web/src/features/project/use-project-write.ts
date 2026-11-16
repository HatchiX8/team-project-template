import { useRef, useState } from "react";

export function useProjectWrite() {
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function run(write: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setPending(true);
    setError("");
    try {
      await write();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "操作失敗");
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return { pending, error, run };
}
