"use client";

import { SelectInput } from "@/components/common/input";

export type PaginationLabels = {
  summary: string;
  navigation: string;
  previous: string;
  next: string;
  page: (page: number) => string;
  pageSize: string;
};

type PageSizeControl =
  | {
      showPageSize?: boolean;
      onPageSizeChange: (pageSize: number) => void;
      pageSizeOptions?: readonly number[];
    }
  | { showPageSize: false; onPageSizeChange?: never; pageSizeOptions?: never };

export type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  labels: PaginationLabels;
  disabled?: boolean;
  className?: string;
} & PageSizeControl;

const buttonClass =
  "flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring disabled:cursor-not-allowed";
const arrowClass = `${buttonClass} border border-border bg-surface text-text-primary enabled:hover:bg-subtle-hover enabled:active:bg-subtle-pressed disabled:border-disabled-border disabled:bg-disabled-bg disabled:text-disabled-text`;

/** 受控分頁載具；不查詢資料、不維護頁碼，也不決定切換筆數後的查詢順序。 */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  labels,
  disabled = false,
  className = "",
  showPageSize = false,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
}: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, page), pages);
  // 只產生必要頁碼，避免總筆數很大時建立與總頁數等長的陣列。
  const visiblePages =
    pages <= 7
      ? Array.from({ length: pages }, (_, index) => index + 1)
      : [
          ...new Set([
            1,
            pages,
            currentPage - 1,
            currentPage,
            currentPage + 1,
            ...(currentPage <= 2 ? [2, 3] : []),
            ...(currentPage >= pages - 1 ? [pages - 2, pages - 1] : []),
          ]),
        ]
          .filter((number) => number >= 1 && number <= pages)
          .sort((a, b) => a - b);
  const sizes = [...new Set([...pageSizeOptions, pageSize])]
    .filter((size) => Number.isSafeInteger(size) && size > 0)
    .sort((a, b) => a - b);

  return (
    <div
      className={`flex min-w-0 flex-wrap items-center justify-between gap-3 px-5 py-3 ${className}`}
    >
      <span className="text-sm text-text-secondary" aria-live="polite">
        {labels.summary}
      </span>
      <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-4">
        {showPageSize && (
          <label className="flex items-center gap-2 text-sm whitespace-nowrap text-text-secondary">
            {labels.pageSize}
            <SelectInput
              className="w-22"
              value={pageSize}
              disabled={disabled}
              onChange={(event) =>
                onPageSizeChange?.(Number(event.target.value))
              }
            >
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </SelectInput>
          </label>
        )}
        <nav
          aria-label={labels.navigation}
          className="flex max-w-full items-center gap-1 overflow-x-auto"
        >
          <button
            type="button"
            aria-label={labels.previous}
            className={arrowClass}
            disabled={disabled || currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 6-6 6 6 6" />
            </svg>
          </button>
          {visiblePages.map((number, index) => (
            <span key={number} className="flex shrink-0 items-center gap-1">
              {index > 0 && number - visiblePages[index - 1] > 1 && (
                <span
                  className="w-7 text-center text-text-secondary"
                  aria-hidden="true"
                >
                  …
                </span>
              )}
              <button
                type="button"
                aria-label={labels.page(number)}
                aria-current={currentPage === number ? "page" : undefined}
                disabled={disabled}
                onClick={() => {
                  if (number !== currentPage) onPageChange(number);
                }}
                className={`${buttonClass} ${currentPage === number ? "bg-primary font-medium text-surface enabled:hover:bg-primary-hover enabled:active:bg-primary-pressed" : "bg-transparent text-text-primary enabled:hover:bg-subtle-hover enabled:active:bg-subtle-pressed"} disabled:bg-disabled-bg disabled:text-disabled-text`}
              >
                {number}
              </button>
            </span>
          ))}
          <button
            type="button"
            aria-label={labels.next}
            className={arrowClass}
            disabled={disabled || currentPage >= pages}
            onClick={() => onPageChange(currentPage + 1)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
          </button>
        </nav>
      </div>
    </div>
  );
}
