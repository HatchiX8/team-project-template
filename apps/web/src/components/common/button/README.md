# Button

**文件狀態：已核准。** 依工程師本次確認，核准必要的說明與範例修正；元件驗收狀態不變。

提供一般操作按鈕的外觀、props 與使用方式，適用於 `@/components/common/button`。

> 本文件移置原共用目錄的元件說明，本輪說明與範例修正已由工程師確認；元件驗收狀態不因此改變。

## 使用說明

青綠主色搭配左上方徑向亮面、細邊框與內側亮邊。支援 Hover、Pressed、鍵盤焦點、原生 `disabled`；停用時移除漸層與陰影。預設最小高度 48px、字級 16px，寬度依內容調整，沒有尺寸變體；`variant` 提供 `primary`（預設）與 `danger`。

| Props | 能力 |
| --- | --- |
| `children` | 必填，按鈕文字，由使用端從語系檔提供 |
| `variant` | 選填 `primary`／`danger`，預設 `primary`；danger 用於使用端明確指定的危險操作 |
| `icon` | 選填 `ReactNode`，顯示於文字前，視為裝飾性圖示 |
| `className` | 補充版面 utility，例如 `w-full justify-start`；不保證衝突的視覺 class 能覆寫內建樣式 |
| 原生 button props | 支援 `disabled`、`onClick`、`ref`、ARIA 等屬性；`type` 預設為 `button`，表單送出須指定 `submit` |

以下示例的 `t` 由使用端透過 next-intl 取得：

```tsx
import { Button } from "@/components/common/button";

<Button disabled={isSaving} onClick={handleSave}>
  {t("save")}
</Button>;
```

元件不讀取 Redux 或 API，也不內建 loading 狀態。可由 Server 或 Client Component 引用；事件處理函式必須由 Client Component 提供。元件輸出原生 `button`，僅用於操作；頁面導航應使用連結，不以按鈕取代連結語意。/examples 中的側邊選單外觀僅供視覺比較，未接導航。

`variant="danger"` 使用紅色實心背景，不沿用綠色漸層；Normal、Hover、Pressed 分別引用[全域樣式]的 `danger`、`danger-hover`、`danger-pressed`。兩種 variant 都保留鍵盤焦點及共用停用外觀；停用時不套用 Hover／Pressed。

```tsx
<Button variant="danger" onClick={handleDisable}>
  {t("confirmDisable")}
</Button>;
```

## 關聯文件

- [共用 UI 元件目錄]：元件清單與公開入口。
- [前端元件規範]：元件責任、樣式與語系規則。

[共用 UI 元件目錄]: ../README.md
[前端元件規範]: ../../../../docs/components.md

[全域樣式]: ../../../config/globals.css
