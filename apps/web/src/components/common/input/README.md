# Input

**文件狀態：已核准。** 依工程師本次確認，核准必要的說明與範例修正；元件驗收狀態不變。

說明 `@/components/common/input` 的 `TextInput`、`SelectInput` 與 `DateInput`，供表單使用端選擇。

> 本文件移置原共用目錄的元件說明，本輪說明與範例修正已由工程師確認；元件驗收狀態不因此改變。

## 使用說明

三種輸入框共用同一外框：高度 48px、左右內距 16px、`input-border` 框線、圓角 6px、白底、字級 16px，寬度預設填滿容器。支援 placeholder、鍵盤焦點與原生 `disabled`；使用端設定 `aria-invalid` 時改為 2px `danger` 框線。沒有尺寸或樣式變體。

| 元件 | 輸出 | 能力 |
| --- | --- | --- |
| `TextInput` | 原生 `input` | `type` 預設 `text`，僅接受 `text`、`search`、`email`、`tel`、`url`、`password` |
| `SelectInput` | 原生 `select` 包在定位容器內 | 選項以 `option` 作為 `children` 傳入；隱藏瀏覽器預設箭頭，改顯示裝飾性向下箭頭；`className` 套用於外層容器，用於調整寬度等版面 |
| `DateInput` | 原生 `input type="date"` | `value`、`min`、`max` 使用 `YYYY-MM-DD`；不含時間與時區，日曆面板由瀏覽器提供 |

`TextInput`、`DateInput` 的 `className` 套用於輸入框本身，用於補充版面 utility；不保證衝突的視覺 class 能覆寫內建樣式。三者皆支援原生 props，例如 `value`、`onChange`、`name`、`required`、`ref`、ARIA 屬性。

以下示例的 `t` 由使用端透過 next-intl 取得：

```tsx
import { DateInput, SelectInput, TextInput } from "@/components/common/input";

<>
  <label htmlFor="name">{t("name")}</label>
  <TextInput
    id="name"
    value={name}
    onChange={(event) => setName(event.target.value)}
    aria-invalid={Boolean(nameError)}
    aria-describedby="name-message"
  />
  <p id="name-message">{nameError ?? t("nameHint")}</p>

  <SelectInput aria-label={t("category")} value={categoryId} onChange={handleCategory}>
    <option value="">{t("selectCategory")}</option>
  </SelectInput>

  <DateInput aria-label={t("startDate")} value={startDate} onChange={handleStart} />
</>;
```

元件只提供輸入框本身，不含標籤、「必填」標示、提示或錯誤文字，也不做格式驗證；這些由使用端組合，並以 `id`／`htmlFor` 或 `aria-label` 提供可及名稱，以 `aria-describedby` 連結提示與錯誤訊息。元件不讀取 Redux 或 API，可由 Server 或 Client Component 引用；事件處理函式必須由 Client Component 提供。`DateInput` 的值不是 API 日期時間；送出格式依對應 API Contract 與[共用規範][date-convention]由使用端處理，顯示 API 時間仍使用 `formatDateTime`。輸入框內的日期顯示樣式由瀏覽器語系決定，元件無法指定。

## 關聯文件

- [共用 UI 元件目錄]：元件清單與公開入口。
- [前端元件規範]：元件責任、樣式與語系規則。

[共用 UI 元件目錄]: ../README.md
[前端元件規範]: ../../../../docs/components.md

[date-convention]: ../../../../../../docs/project/conventions.md#日期與時間
