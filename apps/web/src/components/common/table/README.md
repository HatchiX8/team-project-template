# Table

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

說明 `@/components/common/table` 的欄位設定、資料傳入、載入狀態及使用限制。

> 本文件移置原共用目錄的元件說明，不變更既有核准與驗收狀態。

## 使用說明

使用原生 `table` 呈現，統一外框、表頭、儲存格間距、列 Hover 與可鍵盤聚焦的橫向捲動容器。欄位定義、資料、文字及儲存格操作皆由使用端傳入；元件不呼叫 API、不讀寫 Redux、不自行搜尋或排序。

| Props | 能力 |
| --- | --- |
| `columns` | 至少一個 `TableColumn<T>`；依陣列順序顯示欄位 |
| `data` | 唯讀資料陣列，可為 API 回傳後由 Block 整理的資料 |
| `getRowKey(row)` | 回傳資料列的穩定且唯一識別值；避免使用陣列索引 |
| `caption` | 表格名稱，同時作為捲動容器的可及名稱；畫面以視覺隱藏 caption 呈現 |
| `emptyMessage` | 沒有資料時呈現的內容，由使用端從語系檔提供 |
| `loadingContent` | 選填；值不是 `undefined` 時顯示載入列並設定 `aria-busy`，暫不渲染資料列或空狀態；非載入時傳 `undefined` |
| `className` | 補充外層容器的版面 class |
| `tableClassName` | 補充原生 table 的 class，例如 `min-w-[820px]`，決定何時橫向捲動 |

`TableColumn<T>` 提供唯一的 `key`、表頭 `header`、儲存格 `render(row)`，以及選填的 `align`（`left`／`center`／`right`，預設 `left`）與 `className`。欄位的 `className` 同時套用於表頭及儲存格，可設定寬度與換行；使用完整 Tailwind class，不在執行期組合 class 名稱。補充 class 不保證能覆寫衝突的內建樣式。

以下為使用端接線示例；`rows`、`isLoading`、`t` 與 `onEdit` 由呼叫端提供：

```tsx
import { Table, type TableProps } from "@/components/common/table";

type Row = { id: string; name: string };

const columns: TableProps<Row>["columns"] = [
  { key: "name", header: t("name"), render: (row) => row.name },
  {
    key: "actions",
    header: t("actions"),
    render: (row) => <button type="button" onClick={() => onEdit(row)}>{t("edit")}</button>,
  },
];

<Table
  columns={columns}
  data={rows}
  getRowKey={(row) => row.id}
  caption={t("title")}
  emptyMessage={t("empty")}
  loadingContent={isLoading ? t("loading") : undefined}
  tableClassName="min-w-[820px]"
/>;
```

Table 沒有自行宣告 Client 邊界；可在 Server Component 內建立欄位後直接渲染，或在 Client Component 內使用。包含事件的 `render` 須位於 Client 端；不得把欄位函式或 `getRowKey` 從 Server Component 當作 props 跨入 Client Component。狀態標籤、權限、API、分頁、排序、勾選與彈窗由使用端管理，第一版不內建這些行為。

清洗目標只保留通用人員管理表格，移除公司及客戶／內部分類；資料與搜尋留在 `maintenancePanel`，欄位與操作留在頁面內的 `maintenance-table`。

## 關聯文件

- [共用 UI 元件目錄]：元件清單與公開入口。
- [前端元件規範]：元件責任、樣式與語系規則。

[共用 UI 元件目錄]: ../README.md
[前端元件規範]: ../../../../docs/components.md
