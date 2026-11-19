# 根路由狀態頁

> 說明 Web 的載入、執行期錯誤與找不到頁面備援，以及 Provider 與錯誤邊界的涵蓋範圍。
>
**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

## 適用範圍

適用於 `src/app/loading.tsx`、`error.tsx`、`not-found.tsx`。文字依[前端語系]，配色與互動狀態沿用[前端樣式設定]，不處理[前端路由]中的登入與權限導頁。

## 檔案責任

| 檔案 | 行為 |
| --- | --- |
| `src/app/loading.tsx` | 同步 Server Component，讀取語系並顯示路由 Suspense 備援，提供 `role="status"` 與 polite 公告 |
| `src/app/error.tsx` | Client Component，處理邊界內未捕捉的渲染錯誤，顯示通用提示與重試按鈕 |
| `src/app/not-found.tsx` | Server Component，使用 `getTranslations` 顯示找不到頁面提示 |
| `src/config/locales/zh-TW.json` | `routeStatus` 的所有畫面文字 |

## Provider 與邊界

既有 Root Layout 的 `NextIntlClientProvider` 與 Redux Provider 包住路由內容。Next.js 在其內建立路由錯誤邊界，因此 `error.tsx` 可使用 `useTranslations`；兩個 Server 狀態頁由 next-intl 的請求設定取得文字。Root Layout 不需改為 Client Component。

根 `error.tsx` 可涵蓋下層 page、loading、not-found 與子路由 layout 的未捕捉錯誤；子路由若有更近的 error 邊界，優先使用該邊界。它不捕捉同層 Root Layout、template 或 Provider 本身的錯誤，也不替代事件處理函式與非同步 API 的錯誤處理。本次未新增 `global-error.tsx`。

## 重試互動

目前 Next.js 16.3.8 的原生 `retry()` 會重新取得並渲染錯誤邊界內的內容；本次按鈕直接呼叫它。沒有將僅清除錯誤狀態的 `reset()` 當作重新取得內容，也不另加 `router.refresh()` 或整頁重新整理。

重試不保證成功：若錯誤仍存在，會再次顯示錯誤備援。沒有加入自動重試、業務 API 重送或資料寫入流程。按鈕具 hover、active 與鍵盤 focus 樣式；畫面只顯示語系提示，不顯示原始 `error.message`、stack 或 digest。

## 載入與找不到頁面

`loading.tsx` 是路由區段的 Suspense 備援，不代表所有 Client API 請求的 loading 狀態；後續 API 讀取中狀態仍由使用端管理。根 Layout 自身尚未完成時，也不保證顯示此備援。

根 `not-found.tsx` 處理未匹配網址，以及沒有更近 not-found 備援的 `notFound()`。不增加 catch-all 路由或語系路由。HTTP 狀態依 Next.js 原生規則：非串流回應為 404，已開始串流的回應可能為 200，不能單憑畫面顯示推定 HTTP 狀態。

找不到頁面只提供提示；返回首頁、返回上一頁、自動導頁等互動尚未定義，本次未加入。

## 關聯文件

- [前端語系]
- [前端樣式設定]
- [前端路由]
- [Next.js error]
- [Next.js loading]
- [Next.js not-found]
- [next-intl 錯誤頁]

[前端語系]: ../localization.md
[前端樣式設定]: ./styling.md
[前端路由]: ../routing.md
[Next.js error]: https://nextjs.org/docs/app/api-reference/file-conventions/error
[Next.js loading]: https://nextjs.org/docs/app/api-reference/file-conventions/loading
[Next.js not-found]: https://nextjs.org/docs/app/api-reference/file-conventions/not-found
[next-intl 錯誤頁]: https://next-intl.dev/docs/environments/error-files
