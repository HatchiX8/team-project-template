---
name: tailwind-css
description: Developer 撰寫或修改 Tailwind 樣式時，核對實際安裝的 v4 版本、採用 canonical classes 並驗證產出的選擇器與樣式。
---

# Tailwind CSS 技術規則

適用於 Tailwind utility、variant（條件前綴）、CSS 與 class 字串的新增或修改，包含 JSX、條件分支、常數、元件預設值與從原型複製的樣式。

## 產碼前確認

- 先確認受影響 workspace 實際解析到的 `tailwindcss` 版本、樣式入口與載入的主題／自訂 variant；`package.json` 的版本範圍不能代替已安裝版本。以該版本為準，不自行升級到最新版本。
- 將「該版本可編譯」與「符合該版本標準寫法」分開判斷；本任務的產碼必須同時符合兩者。不要只憑 v4 主版本、模型記憶、原型或相鄰程式碼決定寫法。
- 不確定標準名稱或 variant 組合時，先查該安裝版本的工具／原始碼，必要時查官方文件；確認支援後再採用。任意變體也可能在 v4 合法，但有等效標準組合時仍須改用標準組合。

## 寫法與樣式組合

- 新增或修改 Tailwind 樣式時，使用 Tailwind CSS v4 的語法與專案既有設定；不要引入 v3 專用寫法。
- 必須優先使用專案實際安裝版本支援的標準名稱與簡寫（canonical classes）；「仍可編譯」不代表符合本規則。相容舊名稱或任意值／任意變體寫法已有等效標準寫法時，使用標準寫法。
  - 例如 `break-words` 改用 `wrap-break-word`；不得誤改為行為不同的 `break-all`。
  - 例如 `group-has-[[data-standalone-page]]/app-shell:hidden` 改用 `group-has-data-standalone-page/app-shell:hidden`；同條件的 `:p-0` 等 utility 亦適用。轉換須保留具名 group、屬性條件與原 utility。
  - 選擇器須檢查是否可由內建 variant 組合表達。例如支援此標準形式的版本中，`[&>[role=region]]:rounded-none` 改用 `*:[[role=region]]:rounded-none`；相同前綴的 `border-0`、`shadow-none` 也須一併處理。這裡的 `*:` 限定直接子元素，`[[role=region]]:` 再篩選屬性；不得誤改成所有後代或所有子元素。
  - 標準寫法無法表達原選擇器或數值時，才保留必要的任意值／任意變體；不得為消除提示改變樣式語意。
  - 數值尺寸也必須檢查，不只檢查舊名稱：依專案 spacing 換算可表示的 `w`、`h`、`min-w`、`max-w`、`basis`、`leading` 等值，優先使用 v4 數值 utility。例如預設 spacing 與 16px 根字級下，`max-w-[480px]` → `max-w-120`、`max-w-[360px]` → `max-w-90`、`min-w-[1000px]` → `min-w-250`、`leading-[30px]` → `leading-7.5`。
  - px 換成 spacing utility 可能改為 rem，必須核對專案 spacing、根字級及縮放影響；一般版面尺寸採用標準尺度，不得僅因單位不同就略過整理。正式需求明定固定 CSS px（例如手機斷點）時仍保留其單位，不擅自轉換；完成回報說明本次涉及的單位變化。
  - 可清楚拆解的複合值也應檢查，例如 `flex-[1_1_260px]` 可在上述尺度下寫成 `grow shrink basis-65`。無標準對應的精確字級、必要的 `calc()` 或複雜選擇器可保留 `[...]`；方括號本身不是語法錯誤，不為清除方括號而改變設計。
- 需要調整入口樣式或主題時，依 v4 的 `@import "tailwindcss";`、`@theme` 等方式及現有樣式結構處理，不為套用此規則順手遷移無關檔案。
- 預設在使用處保留 utility class。
- 只有符合以下任一條件，才評估抽到 CSS 並以 `@apply` 組合；符合條件代表可以評估，不代表必須抽出：
  1. 同一處超過 10 個 class，**且**這些 class 都屬於寫法較長的 class，導致該處明顯難以閱讀或維護。
     - 只有數量超過 10 個、但存在容易閱讀的簡短 class 時，不因數量單獨抽出。
  2. 多處需要一模一樣的視覺樣式組合，抽成一個有語意的共用 class 可以避免重複。
     - 此條件不受 10 個 class 的門檻限制。
- 評估時比較抽出前後的可讀性與維護成本；只有確實更清楚時才使用 `@apply`。
- 避免為單次、少量且容易閱讀的 utility class 增加額外 CSS，也不要為近似但實際不同的需求強行共用樣式。
- 使用 `@apply` 時只套用目前 v4 可辨識的 utility，並確認 CSS 所在位置可存取所需主題與自訂 utility；若是 CSS module 等獨立樣式檔，依 v4 的 `@reference` 機制處理。
- 修改後以專案可用的樣式建置驗證結果。

## 修改後的 class 檢查

依序完成下列檢查，範圍限於本次新增或修改的 class，不擴大為全專案樣式遷移：

1. 從實際變更收集 class，涵蓋條件分支與抽出的常數；逐項檢查 utility 名稱、任意數值與複合值，以及每一段 variant。特別檢查 `[&…]` 選擇器、屬性條件、`group`／`peer` 與子元素組合，不能只查 utility 最後一段。
2. 可取得 Tailwind CSS IntelliSense 診斷時，處理本次變更的 `suggestCanonicalClasses` 提示；先確認建議符合安裝版本且語意等效。無法取得診斷時，仍須依該版本的工具、原始碼或官方文件核對上述候選，不得直接略過。
3. 使用本機 canonicalize 工具時，核對工具版本、載入的主題及單位換算選項；若使用未穩定的內部 API，先確認該版本的實際介面。沒有回傳建議不代表編輯器也沒有提示，仍須檢查任意數值、複合值及 variant 組合。
4. 對改寫的選擇器與有疑義的候選，使用已安裝版本比對轉換前後的 CSS 宣告、選取對象、直接子元素／後代關係及 specificity；並確認與相鄰 class 的層疊結果。語意等效後才替換，再以專案樣式建置驗證。任意值轉換涉及單位時，另依前述尺寸規則核對。

### 完成條件與回報

- 已確認有等效標準寫法的本次 class 必須完成替換；保留任意值／任意變體時，須有無法等效表達或必須保留精確值／單位等具體理由。不得為消除提示而改變樣式語意。
- 分別判斷「標準寫法建議」與「CSS 屬性衝突」：`suggestCanonicalClasses` 是等效寫法建議，不等同於多個 class 設定相同 CSS 屬性的衝突；衝突仍須按 breakpoint、狀態與選擇器條件判斷。
- 完成回報簡述實際安裝版本、標準寫法的核對方式及結果；有保留的例外或未確認項目時，列出位置與原因。未能取得編輯器診斷時須明說；無法完成替代核對時，標示該項未驗證，不得宣稱標準寫法檢查完成。
- build 通過只表示可建置，不能取代標準寫法與 class 衝突檢查；一般 ESLint 或 Prettier 通過也不能證明沒有 canonical 提示。不得以關閉診斷或降低提示等級代替修正。

## 官方參考

- [Tailwind variants]：核對條件前綴及選擇器組合，使用時須確認與安裝版本相符。
- [IntelliSense canonical 診斷]：標準寫法建議與診斷設定的說明。

[Tailwind variants]: https://tailwindcss.com/docs/hover-focus-and-other-states
[IntelliSense canonical 診斷]: https://github.com/tailwindlabs/tailwindcss-intellisense#tailwindcsslintsuggestcanonicalclasses
