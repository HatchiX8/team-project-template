import type { ReactNode } from "react";
import Link from "next/link";

export type MenuItem = Readonly<{
  id: string;
  href: string;
  label: string;
  icon: ReactNode;
  active: boolean;
}>;

type MenuProps = Readonly<{
  label: string;
  items: readonly MenuItem[];
}>;

// 選單項目由上層傳入；版面不假設登入者、角色或尚未實作的頁面網址。
export function Menu({ label, items }: MenuProps) {
  return (
    <aside className="sticky top-16 h-[calc(100dvh-4rem)] w-62 shrink-0 self-start overflow-y-auto border-r border-divider bg-surface px-3.5 py-5 max-xl:w-56 max-md:static max-md:h-auto max-md:w-full max-md:overflow-x-auto max-md:border-r-0 max-md:border-b max-md:px-4 max-md:py-3">
      <nav aria-label={label}>
        <ul className="flex flex-col gap-1 max-md:flex-row">
          {items.map((item) => (
            <li key={item.id} className="max-md:shrink-0">
              <Link
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-md px-3 text-base whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring ${
                  item.active
                    ? "bg-selected font-semibold text-selected-text hover:bg-subtle-pressed"
                    : "text-text-secondary hover:bg-subtle hover:text-text-primary active:bg-subtle-pressed"
                }`}
              >
                <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
