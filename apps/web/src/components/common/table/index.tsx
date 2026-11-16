import type { Key, ReactNode } from "react";

export type TableColumn<T> = {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: "left" | "center" | "right";
  /** 使用完整 Tailwind class，例如 w-48；不動態組合 class 名稱。 */
  className?: string;
};

export type TableProps<T> = {
  columns: readonly [TableColumn<T>, ...TableColumn<T>[]];
  data: readonly T[];
  getRowKey: (row: T) => Key;
  caption: string;
  emptyMessage: ReactNode;
  /** 提供內容時顯示載入列，不渲染資料或空狀態；未提供時顯示 data。 */
  loadingContent?: ReactNode;
  className?: string;
  tableClassName?: string;
};

const alignment = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/** 純表格載具：欄位、資料、文字與儲存格操作皆由使用端提供。 */
export function Table<T>({
  columns,
  data,
  getRowKey,
  caption,
  emptyMessage,
  loadingContent,
  className = "",
  tableClassName = "",
}: TableProps<T>) {
  const isLoading = loadingContent !== undefined;

  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className={`min-w-0 overflow-x-auto rounded-xl border border-divider bg-surface shadow-[0_1px_2px_rgba(13,62,57,0.04),0_6px_20px_rgba(13,62,57,0.05)] focus-visible:outline-2 focus-visible:outline-focus-ring ${className}`}
    >
      <table
        aria-busy={isLoading}
        className={`w-full border-collapse text-left ${tableClassName}`}
      >
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`bg-subtle px-4 py-3 text-sm leading-5 font-semibold whitespace-nowrap text-text-secondary ${alignment[column.align ?? "left"]} ${column.className ?? ""}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading || data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-sm text-text-secondary"
              >
                <span role="status">
                  {isLoading ? loadingContent : emptyMessage}
                </span>
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr key={getRowKey(row)} className="hover:bg-subtle/40">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`border-t border-divider px-4 py-3 align-middle text-sm leading-5 ${alignment[column.align ?? "left"]} ${column.className ?? ""}`}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
