# 共用模組範本核對

Encoding: UTF-8

適用於 Web 頁面區塊、Feature 與 Server 模組的開發、測試及 Review。只核對本次範圍內適用的部分。橫跨 Web 與 Server 時，分別對照兩端的規範。

- **Web**：讀取 [前端架構] 並對照 `apps/web/src/features/module-template/`。核對入口與匯出、元件與 API 的放置方式、型別、命名及引用方向。
- **Server**：讀取 [後端架構] 與其引用的 [模組開發規範]，並對照 `apps/server/src/modules/module-template/`。核對 Route、Controller、Service、Repository、Types 的檔名、責任、依賴方向與路由掛載。
- 以已核准的架構要求及其適用例外為判準。範本用來確認實作方式，產品行為與測試預期依已核准的模組規格和 API Contract。範本與正式依據不一致時，記錄差異並依正式依據判斷。
- 核對時記錄適用的規則、實際檔案位置、差異及影響。缺少依據或版本證據時標明無法確認的項目與原因。不適用時記錄理由。

[前端架構]: ../apps/web/docs/architecture.md
[後端架構]: ../apps/server/docs/architecture.md
[模組開發規範]: ../apps/server/src/modules/README.md
