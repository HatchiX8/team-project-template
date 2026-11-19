# 前端樣式設定

> 說明 `apps/web` 的 Tailwind CSS 與 PostCSS 接線、全域樣式入口及樣式層級，讓前端頁面共用相同的樣式建置方式。
>
**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

## 適用範圍

適用於 `apps/web/postcss.config.mjs` 與 `apps/web/src/config/globals.css`。技術選用見[系統架構]；元件樣式的使用規則見[前端元件規範]。

## 設定檔責任

| 檔案 | 責任 |
| --- | --- |
| `postcss.config.mjs` | 由 Next.js 載入，啟用 `@tailwindcss/postcss` 插件 |
| `src/config/globals.css` | 集中管理色彩與全域樣式，以 `@import "tailwindcss";` 載入 Tailwind v4 的主題、Preflight 與 utility |
| `src/app/layout.tsx` | 透過 `@/config/globals.css` 引入全域樣式，讓樣式套用至 App Router 頁面 |

目前沿用 `package.json` 既有的 Tailwind v4、PostCSS 與 `@tailwindcss/postcss`，不另外建立 v3 的 `tailwind.config.js` 或 `@tailwind` 入口指令。

## 全域樣式

全域基礎樣式放在 `@layer base`，只保留字型與 `color-scheme: light`。已移除深色根背景，以及 main、section、h1、p 與 .eyebrow 的展示專用排版；各頁自行宣告尺寸、間距與置中方式。Tailwind utility 所在的 `utilities` layer 優先於 `base`，讓頁面的 `className` 可以覆寫基礎樣式。

此接線包含 Tailwind Preflight 的基礎重設；新增頁面時，依[前端元件規範]使用 Tailwind utility 定義外觀。

## RWD 樣式入口

RWD 樣式入口也集中在 `globals.css`：以 `@theme` 新增 `xs`，並以 `@custom-variant` 提供 `mobile:`。尺寸、包含邊界的差異及使用範例統一見[前端 RWD 設計規範]；既有 Tailwind 斷點保留，未調整業務頁面。

## 全域配色

依工程師提供的「系統樣式設定檔.png」配色，在 `globals.css` 的 `@theme static` 集中定義色彩。`static` 讓色彩變數即使尚未用於 class，也會輸出至全域 CSS；保留既有語意色彩；Root Layout 使用 page／text-primary 提供淺色背景與文字色。

### 品牌色階

| 名稱 | 色碼 | 圖示用途 |
| --- | --- | --- |
| `primary-50` | `#EFF7F5` | 背景 |
| `primary-100` | `#E0EFEB` | 選取底色 |
| `primary-200` | `#C4E2DC` | 輕量強調 |
| `primary-300` | `#9CCDC7` | 柔霧薄荷 |
| `primary-400` | `#73B4AB` | 裝飾色 |
| `primary-500` | `#43988F` | 輔助青綠 |
| `primary-600` | `#287D74` | 輔助按鈕 |
| `primary-700` | `#176D68` | 主色 |
| `primary-800` | `#12554F` | Hover |
| `primary-900` | `#0D3E39` | Pressed |

`primary`、`primary-hover`、`primary-pressed` 分別引用 700、800、900；`mint` 引用 300。

### 中性色與狀態色

| 名稱 | 色碼或引用 | 用途 |
| --- | --- | --- |
| `ivory` | `#F5F2EB` | 象牙底色 |
| `ink`、`text-primary` | `#263330` | 主要文字 |
| `surface` | `#FFFFFF` | 卡片 |
| `page` | `#FBFAF6` | 頁面背景 |
| `ice`、`info-bg` | `#EDF6F7` | 冰藍點綴與資訊淺底 |
| `input-border` | `#7B918A` | 輸入框框線 |
| `text-secondary` | `#566761` | 次要文字 |
| `success`／`success-bg` | `#276F57`／`#E0EEE6` | 成功文字／淺底 |
| `warning`／`warning-bg` | `#8A5A16`／`#FFF3DB` | 提醒文字／淺底 |
| `danger`／`danger-bg` | `#B23A3A`／`#FCECEC` | 錯誤文字／淺底 |
| `danger-hover` | `danger` 85% 與黑色 15% 混色 | 危險操作按鈕 Hover |
| `danger-pressed` | `danger` 70% 與黑色 30% 混色 | 危險操作按鈕 Pressed |
| `info` | `#406E86` | 資訊文字 |

使用時加上 Tailwind 的屬性前綴，例如 `bg-primary`、`hover:bg-primary-hover`、`text-ink`、`border-input-border`、`bg-success-bg text-success`。原生 CSS 也可讀取 `var(--color-primary)`。狀態色只定義視覺用途，不決定項目狀態或業務行為。

### 共用元件狀態

以下用途延伸自既有品牌色階與中性色，不增加新的色相：

| 名稱 | 引用 | 用途 |
| --- | --- | --- |
| `focus-ring` | `primary` | 鍵盤焦點外框 |
| `disabled-bg` | `primary-100` | 停用背景 |
| `disabled-text` | `text-secondary` | 停用文字 |
| `disabled-border` | `primary-200` | 停用框線 |
| `border` | `primary-200` | 一般卡片與容器邊框 |
| `divider` | `primary-100` | 表格、列表的裝飾性分隔線 |
| `subtle` | `primary-50` | 淺底按鈕背景 |
| `subtle-hover` | `primary-100` | 淺底按鈕 Hover |
| `subtle-pressed` | `primary-200` | 淺底按鈕按下背景 |
| `subtle-text` | `primary-800` | 淺底按鈕文字 |
| `row-hover` | `primary-50` | 列表與表格列 Hover |
| `selected` | `primary-100` | 已選項目背景 |
| `selected-text` | `primary-800` | 已選項目文字 |
| `overlay` | `ink` 混合 45% 不透明度 | 彈窗背景遮罩 |

- 焦點樣式可使用 `focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface`，讓主色按鈕與焦點環之間保留白色間隔。
- 淺底按鈕可使用 `bg-subtle text-subtle-text hover:bg-subtle-hover active:bg-subtle-pressed`；薄荷與淺色階底色不搭配白字。
- 停用元件可使用 `disabled:bg-disabled-bg disabled:text-disabled-text disabled:border-disabled-border`，並實際設定 `disabled`；色彩本身不會停用互動。Hover／Active 限可互動狀態，例如 `enabled:hover:bg-primary-hover enabled:active:bg-primary-pressed`。
- 一般邊框與分隔線用於視覺分組；需要辨識輸入範圍的表單控制項仍使用 `input-border`。
- 已選項目可使用 `bg-selected text-selected-text`；元件仍須以勾選圖示、文字或適當的選取語意表達狀態，不只依靠底色。
- 遮罩使用 `bg-overlay`，僅設定背景色，不對整個彈窗套用 `opacity`。

## 啟動與建置

在 Repository 根目錄執行 `npm run dev:web` 啟動 Web；執行 `npm run build --workspace @replace-me-team-project/web` 建置 Web。Next.js 會透過 PostCSS 編譯入口 CSS，無須另外啟動 Tailwind CLI。

## 關聯文件

- [系統架構]：前端技術選用
- [前端元件規範]：元件樣式使用規則
- [前端架構]：資料夾責任與引用方向
- [Tailwind PostCSS 官方文件]：Tailwind v4 接線方式

[系統架構]: ../../../../docs/project/architecture.md#技術選用
[前端元件規範]: ../components.md#樣式
[前端架構]: ../architecture.md
[Tailwind PostCSS 官方文件]: https://tailwindcss.com/docs/installation/using-postcss
[前端 RWD 設計規範]: ../responsive-design.md#共用樣式入口
