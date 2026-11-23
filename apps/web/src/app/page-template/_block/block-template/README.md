# Block 最小範例

**文件狀態：待核准。**

供工程師複製單一頁面的 Server Block 分層。已補上可匯入的 BlockTemplate，但依決策不掛入 /page-template 或 `/page-template/[id]`，兩個空白頁面維持原樣。

## 責任與使用

- index.tsx：以 getTranslations 取得 blockTemplate 語系，讀取 api 並組合呈現元件。
- api/types.ts：BlockSummary 型別。api/api.ts：只回傳本機示例筆數，不查詢後端或資料庫。
- api/index.ts：匯出資料存取函式與型別。
- comps/index.ts：BlockSummaryView 只接收已翻譯的文字。

需要時將整個骨架複製到目標頁面的 _block，由該頁組裝；不可讓其他路由引用 page-template 的私有 Block。接入真實資料時替換 api 層並依契約使用共用 http；此範例不代表已接上真實 API。

## 關聯文件

- [前端架構]：頁面區塊與 Feature 的界線。

[前端架構]: ../../../../../docs/architecture.md
