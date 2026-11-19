# Pagination

**文件狀態：已核准。** 依工程師本次指示恢復；已核對本輪僅變更草稿狀態及狀態說明，原有未決與驗收狀態不變。

說明 `@/components/common/pagination` 的受控分頁、每頁筆數開關、樣式與使用方式。

> 本文件移置原共用目錄的元件說明，不變更既有核准與驗收狀態。

## 使用說明

受控的 Client Component，左側顯示使用端提供的總筆數文字，右側依序為每頁筆數選單與頁數切換。支援上一頁／下一頁、頁碼、長列表省略號、`aria-current="page"`、鍵盤焦點及整組停用。不查詢 API、不讀取 Redux，也不持有分頁狀態。

| Props | 能力 |
| --- | --- |
| `page`、`pageSize`、`total` | 必填；頁碼從 1 起、每頁筆數為正安全整數，總筆數為非負安全整數；傳入數值由使用端驗證 |
| `onPageChange(page)` | 必填；回傳使用者選擇的頁碼，使用端更新狀態並查詢資料；點目前頁碼不重複通知 |
| `showPageSize` | 預設 `true`；設為 `false` 時不渲染每頁筆數選單 |
| `onPageSizeChange(size)` | 顯示選單時必填；固定隱藏時可省略。使用端自行更新筆數、重設頁碼及查詢資料 |
| `pageSizeOptions` | 顯示選單時選填，預設 `[10, 25, 50, 100]`；去重、排序、移除無效正整數，補入目前 `pageSize` 避免無對應選項；不取代 API 上限驗證 |
| `labels` | 必填 `PaginationLabels`；`summary`、`navigation`、`previous`、`next`、`pageSize` 為字串，`page(number)` 回傳頁碼的可及名稱。文字皆由使用端讀取語系檔 |
| `disabled` | 預設 `false`；載入時可停用頁碼、箭頭與選單 |
| `className` | 補充外層版面 class，不保證覆寫衝突視覺樣式 |

樣式引用[全域樣式]的語意 token：主色與互動色、`surface`、`text-primary`／`text-secondary`、`border`、`subtle-hover`／`subtle-pressed`、`disabled-*` 與 `focus-ring`。不硬編色碼，不另建一份配色設定；選單引用共用 [Input]。按鈕使用 `size-12`（預設字級下 48px），沿用既有分頁外觀。

以下示例位於 Client Component，`page`、`pageSize`、`total` 與 setter 由使用端管理，`t` 為 `useTranslations("common.pagination")`：

```tsx
import { Pagination } from "@/components/common/pagination";

<Pagination
  page={page}
  pageSize={pageSize}
  total={total}
  onPageChange={setPage}
  showPageSize
  onPageSizeChange={(size) => {
    setPageSize(size);
    setPage(1);
  }}
  labels={{
    summary: t("summary", { total }),
    navigation: t("label"),
    previous: t("previous"),
    next: t("next"),
    page: (number) => t("page", { page: number }),
    pageSize: t("pageSize"),
  }}
/>;
```

隱藏選單時改用 `showPageSize={false}`，此時可省略 `onPageSizeChange` 與 `pageSizeOptions`；若使用動態 boolean 切換，保留 callback 與選項即可。仍須提供 `pageSize`，以計算總頁數。總筆數為 0 時顯示第 1 頁且兩側箭頭停用；超出範圍的 `page` 僅在顯示時夾限，不自動觸發 callback。資料刪除、條件變更後的頁碼修正仍由使用端處理，避免 UI 與查詢狀態不同步。

maintenance 已引用本元件；切換搜尋、頁籤或每頁筆數後重設第 1 頁的行為留在 `maintenancePanel`。共用文字集中於 `common.pagination`。

## 關聯文件

- [共用 UI 元件目錄]：元件清單與公開入口。
- [前端元件規範]：元件責任、樣式與語系規則。

[共用 UI 元件目錄]: ../README.md
[前端元件規範]: ../../../../docs/components.md

[全域樣式]: ../../../config/globals.css
[Input]: ../input/README.md
