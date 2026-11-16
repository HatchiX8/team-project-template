import type { ReactNode } from "react";

export function Panel({
  children,
  className = "",
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  labelledBy?: string;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={`w-full min-w-0 rounded-xl border border-divider bg-surface shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)] ${className}`}
    >
      {children}
    </section>
  );
}
