# Features

**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

放置被 2 個以上 Page 共用的區塊，依區塊本身的功能建立資料夾，不依 `docs/modules` 的模組劃分。每個 Feature 比照 `module-template` 的結構：

```text
features/<featureName>/
├─ api/          # 呼叫 API 的函式與 Request／Response 型別
├─ comps/        # 只屬於本 Feature 的元件
└─ index.tsx     # 本 Feature 對外公開的內容
```

- 只被 1 個 Page 使用的區塊放在該 Page 的 `app/<route>/_block/<blockName>`；第 2 個 Page 也需要使用時，才移入此處。
- Feature 之間禁止互相引用，包含對方的 `index.tsx`。2 個以上 Feature 需要相同的畫面時，外觀拆成不含商業語意的元件放在 `components/common`，商業對照放在 `src/config`。
- Feature 禁止引用 `app`。
- Feature 內禁止放 Redux 定義。Feature 可以讀取 `src/store`；Page 的 `_store` 由 Page 或頁面區塊讀取後，透過 props 傳入。
- API 呼叫必須透過 `src/lib` 的共用 axios，呼叫函式放在本 Feature 的 `api/`；多個 Feature 呼叫相同 API 時，各自撰寫。

詳細規則見[前端架構]、[前端元件規範]與[前端狀態管理]。

[前端架構]: ../../docs/architecture.md
[前端元件規範]: ../../docs/components.md
[前端狀態管理]: ../../docs/state-management.md
