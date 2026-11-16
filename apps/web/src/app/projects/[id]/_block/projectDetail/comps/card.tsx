import { useId, type ReactNode } from "react";

export function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="w-full max-w-none rounded-xl border border-divider bg-surface p-6 shadow-sm max-md:p-4"
    >
      <h2
        id={id}
        className="m-0 mb-5 border-b border-divider pb-4 text-lg font-bold text-primary-900"
      >
        {title}
      </h2>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}
