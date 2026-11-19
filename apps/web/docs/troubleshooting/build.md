# 前端建置排錯

> 記錄 `apps/web` 的範本頁面與 Turbopack CSS worker 問題、已確認的驗證結果及重建方式。
>
**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

## 適用範圍

適用於 Web 的 `build`、`typecheck` 與開發伺服器。環境基準見[專案環境設定]；樣式入口與 PostCSS 接線見[前端樣式設定]。

## 空白範本頁面

頁面範本的列表與詳情路由原為空檔，Next.js 產生路由型別時會回報 `TS2306: File ... is not a module`。

目前檔案位置為 `src/app/page-template/page.tsx` 與 `src/app/page-template/[id]/page.tsx`；兩個範本頁面各自預設匯出回傳 `null` 的元件，保留目錄供後續開發使用，不新增畫面或業務功能。這些範本路由不代表正式功能或登入、權限流程已完成；正式頁面依[前端路由]實作。

## Turbopack CSS 子程序

### 錯誤現象

Turbopack 在處理 `src/config/globals.css` 時，可能回報 `node process exited before we could connect to it with exit code: 0`。這代表 CSS 處理子程序在完成連線前離開，不代表建置成功。

### 已確認結果

- CSS worker 透過 `127.0.0.1` 的 TCP 連線與建置程序溝通。獨立握手診斷在受限沙箱中失敗，在一般執行環境成功。
- 僅在受限環境清除 `.next` 後重建，仍可重現錯誤；切換執行環境後直接使用先前產物，也曾失敗。
- 在一般執行環境清除 `.next`，不加診斷預載，使用原本的 `next build` 已完整通過。未升級套件、未修改 PostCSS 設定或切換預設建置工具。
- 原本的 Turbopack 開發模式已驗證首頁、全域 CSS、更名前的頁面範本列表與詳情路由回傳 HTTP 200。
- 以上結果確認目前可成功建置與開發，但尚不足以確定先前失敗的唯一根因，不應單憑同一錯誤文字判定為 CSS 語法錯誤。

### 重建方式

先停止此專案的開發與建置程序，再於 Repository 根目錄的一般 PowerShell 終端執行。下列刪除僅針對 Next.js 自動產生的 `.next`，不刪除原始碼：

```powershell
Remove-Item -LiteralPath 'apps/web/.next' -Recurse -Force -ErrorAction Stop
npm run build --workspace @replace-me-team-project/web
```

若 `.next` 不存在，略過刪除步驟。建置成功後可執行 `npm run typecheck --workspace @replace-me-team-project/web` 與 `npm run lint --workspace @replace-me-team-project/web`。

若一般終端的乾淨建置仍失敗，保留新的 panic log 與 Node.js／Next.js 版本資訊，繼續確認本機子程序連線、目錄權限及執行環境；不要直接關閉 TypeScript 檢查或改用其他建置工具掩蓋錯誤。

## 關聯文件

- [專案環境設定]：Node.js 與環境基準
- [前端樣式設定]：全域 CSS 與 PostCSS
- [前端路由]：正式頁面與登入、權限規則

[專案環境設定]: ../../../../docs/project/environments.md
[前端樣式設定]: ../setup/styling.md
[前端路由]: ../routing.md
