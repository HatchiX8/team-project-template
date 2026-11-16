# 前端元件規範

> 定義 `apps/web` 各類元件的位置與責任、區塊移動的條件、樣式與動畫的使用方式，讓元件可以重用且責任清楚。
>
> **文件狀態：已核准。**

## 適用範圍

適用於 `apps/web/src` 下的 React 元件，包含 `components/`、`features/` 與 `app/` 下的頁面及頁面區塊。資料夾責任見[前端架構](./architecture.md)；元件內的狀態放置見[前端狀態管理](./state-management.md)。

## 元件分類

| 分類         | 位置                             | 責任                                                              |
| ------------ | -------------------------------- | ----------------------------------------------------------------- |
| 共用 UI 元件 | `components/common`              | 不含商業語意的基礎元件，例如 Button、Input、Dialog、Table         |
| 共用版面元件 | `components/layout`              | 跨頁面使用的版面，例如 Header、Sidebar、Page Container            |
| Feature 區塊 | `features/<featureName>`         | 被 2 個以上 Page 共用的區塊，依功能建立資料夾，例如回報單狀態標籤 |
| 頁面區塊     | `app/<route>/_block/<blockName>` | 只被 1 個 Page 使用的區塊                                         |
| 頁面元件     | `app/**/page.tsx`                | 組裝頁面區塊、Feature 區塊與共用元件                              |

頁面區塊的內部結構見[前端架構](./architecture.md#頁面區塊)。

各類元件可以使用的資料來源：

| 分類         | 呼叫 API | 讀取 Redux                                                                                                                             |
| ------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 共用 UI 元件 | 禁止     | 禁止                                                                                                                                   |
| 共用版面元件 | 禁止     | 可以，例如 Header 讀取目前登入者資訊                                                                                                   |
| Feature 區塊 | 可以     | 可以讀取 `src/store`；禁止直接讀寫 Page 的 `_store`，由 Page 或頁面區塊透過 props 傳入，見[前端架構](./architecture.md#redux-定義位置) |
| 頁面區塊     | 可以     | 可以                                                                                                                                   |
| 頁面元件     | 可以     | 可以                                                                                                                                   |

呼叫 API 一律透過共用 axios，見[前端狀態管理](./state-management.md)。

## 規則

### 開發 UI 前先查共用元件目錄

新增或修改 UI 前，工程師與 Agent 必須先查閱[共用 UI 元件目錄]，依其中的查找流程確認可引用的元件。元件清單、實作狀態、公開入口與登錄方式集中在該目錄維護；規劃中的項目不得當成既有元件引用。

### 共用元件只透過 props 接收資料

**規則**

`components/common` 的元件禁止呼叫 API、禁止讀寫 Redux，資料與事件必須透過 props 傳入。

**說明**

共用元件不依賴特定資料來源，同一個元件才能用在回報單、專案、人員等不同列表。

**範例**

```tsx
// 正確：資料由頁面取得後傳入
<Table data={reports} />;

// 錯誤：Table 自己呼叫回報單 API，只能用在回報單
function Table() {
  useEffect(() => {
    http.get("/reports");
  }, []);
}
```

### 區塊移動的條件

**規則**

區塊只被 1 個 Page 使用時，放在該 Page 的 `_block/<blockName>`；第 2 個 Page 也需要使用時，必須移到 `features`。含商業語意的區塊禁止放入 `components/common`。

Feature 之間禁止互相引用，包含對方的 `index.tsx`。2 個以上 Feature 需要相同的畫面時，必須將外觀拆成不含商業語意的元件放在 `components/common`，商業對照放在 `src/config`，見[前端架構：Feature 之間的引用](./architecture.md#feature-之間的引用)。

**說明**

門檻以 Page 計算。`features` 依區塊本身的功能建立資料夾，不論使用它的 Page 屬於哪個模組。例如回報單狀態標籤同時用在回報單列表頁與詳情頁，因此移到 `features`；它顯示的是回報單狀態，含商業語意，所以不放 `components/common`。`components/common` 只放 Button、Input 這類不含商業語意的基礎元件，見[前端架構](./architecture.md#檔案放置原則)。

若其他 Feature 也需要顯示回報單狀態，不引用回報單狀態標籤所在的 Feature：標籤外觀做成 `components/common` 的元件，只接收顏色與文字，不知道回報單的存在；「回報單狀態對應的顏色與文字」放在 `config/reportStatus.ts`，由各 Feature 讀取後傳入。

### 樣式

RWD 設計方式、尺寸與切換條件集中於[前端 RWD 設計規範]；新增或修改 UI 前須先閱讀，並依本次受影響的版面核對適用條件。本文不重複維護斷點數值。

**規則**

樣式必須使用 Tailwind CSS 的 `className`，禁止使用 inline style。

**例外**

數值需在執行時計算時，可以使用 inline style，例如進度條寬度。

**範例**

```tsx
// 正確
<div className="p-4 text-red-500" />

// 錯誤
<div style={{ padding: 16, color: "red" }} />

// 例外：動態計算的數值
<div className="h-2 bg-green-500" style={{ width: `${percent}%` }} />
```

### 動畫

- framer-motion 只用於頁面轉換動畫，並且只在有需求時使用，依[技術選用](../../../docs/project/architecture.md#技術選用)。
- 頁面轉換以外的動畫（例如按鈕、彈窗）不使用 framer-motion。

### 畫面文字

元件中的畫面文字禁止直接寫死，必須從語系檔讀取，見[前端語系](./localization.md)。

## 共用操作回饋

本階段提供提交狀態、防止重複提交、成功／失敗提示與刪除確認，不新增操作回饋套件。下列為已確認的互動約定，不代表共用工具或各業務頁面已完成實作與接入。

### 提交中與防止重複提交

- 共用 hook 提供 `isPending`；同一 hook 實例執行操作期間，必須阻擋再次提交，不能只靠按鈕重新渲染後的停用狀態。
- 提交期間停用操作按鈕並顯示「處理中…」；操作成功或失敗後恢復可操作狀態。
- 提交狀態由使用端的局部 hook 管理，不放入 Redux；此機制不保證阻擋跨頁面、跨瀏覽器分頁或不同 hook 實例的重複操作。

### 成功與失敗提示

- 使用 Toast 顯示操作結果。成功提示由呼叫端在操作成功後觸發，預設 3 秒自動關閉，也可手動關閉。
- 失敗提示保留至使用者手動關閉；API 錯誤依 `code` 取得語系訊息，未知錯誤使用既有通用訊息，沿用[前端語系的錯誤訊息規則][feedback-error-messages]。
- 主動取消請求不顯示失敗提示；取消不應被顯示成操作成功。
- 提示由頁面或 Feature 決定何時顯示，不在共用 HTTP interceptor 自動顯示，避免同一失敗產生重複通知。
- 操作成功後，呼叫端仍須依[後端資料的取得][feedback-data-refresh]重新取得受影響列表。寫入成功與列表重取失敗必須分開回報，不得將重取失敗描述為寫入失敗。

### 刪除確認

- 使用共用確認視窗，只有使用者明確點選「確認刪除」後才執行刪除。
- 視窗開啟時預設焦點放在取消按鈕；按取消或 Esc 可關閉，點擊遮罩不關閉。
- 使用者確認後關閉視窗，操作端進入提交中狀態，依前述規則防止重複提交及提示結果。
- 確認視窗的開關與目標由使用端局部狀態管理；共用元件透過 props 接收文字與事件，不自行呼叫 API。

### 狀態、元件與文字來源

- Toast 全域佇列放在 `src/store` 的 Redux，不交給 `redux-persist` 保存；重新整理後不還原提示。
- 讀寫 Redux 的 Toast 整合容器放在 `components/layout`；`components/common` 的提示與確認元件只透過 props 接收資料及事件，不直接讀寫 Redux。
- 按鈕、確認視窗與提示文字沿用[前端語系]，包括「處理中…」、「取消」、「確認刪除」及各功能的成功訊息，不在元件中寫死。
- 新增或擴充共用 UI 時，須依既有規則同步登錄[共用 UI 元件目錄]；尚未實作的項目不可提前標記為可引用。

## 關聯文件

- [共用 UI 元件目錄]：可引用元件、搜尋關鍵字與維護流程。
- [前端 RWD 設計規範]：設計基準、版面切換條件與手機情境的待確認範圍。
- [前端架構](./architecture.md)
- [前端狀態管理](./state-management.md)
- [前端語系](./localization.md)
- [系統架構：技術選用](../../../docs/project/architecture.md#技術選用)

[共用 UI 元件目錄]: ../src/components/common/README.md
[前端 RWD 設計規範]: ./responsive-design.md
[前端語系]: ./localization.md
[feedback-error-messages]: ./localization.md#錯誤訊息
[feedback-data-refresh]: ./state-management.md#後端資料的取得
