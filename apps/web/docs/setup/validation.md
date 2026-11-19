# 驗證基礎接線

> 說明 zod 原生驗證、繁體中文訊息與錯誤整理的共用使用方式。
>
**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

## 適用範圍

本文件記錄 Web 的共用驗證實作。表單狀態依[前端狀態管理]，文字來源與錯誤保留規則依[前端語系]。

## 檔案責任

| 檔案 | 責任 |
| --- | --- |
| `src/lib/validation/index.ts` | `createValidationErrorMap` 將 next-intl translator 接到 zod 原生 error 參數 |
| `src/config/locales/zh-TW.json` | `validation` 通用訊息與插值模板 |

不重新匯出 zod，不包裝 schema、`safeParse`、`safeParseAsync` 或 `z.treeifyError`，也不設定全域 `z.config`。共用函式可從 `@/lib/validation` 或 `@/lib` 引用。

## Client 使用方式

在 Client Component 頂層先取得 translator，再於事件處理中驗證：

```ts
import { useTranslations } from "next-intl";
import { z } from "zod";
import { createValidationErrorMap } from "@/lib/validation";

// Client Component 內，Hooks 不放在事件處理函式中。
const t = useTranslations("validation");
const error = createValidationErrorMap(t);

// schema 與 input 由使用端依需求提供。
const result = schema.safeParse(input, { error });
if (!result.success) {
  const errors = z.treeifyError(result.error);
  // errors.errors：根層級錯誤
  // errors.properties?.欄位名稱?.errors：欄位的完整訊息陣列
  // errors.properties?.陣列欄位?.items?.[索引]?.errors：陣列項目錯誤
}
```

上例為接線片段，`schema`、`input` 與 React 狀態由實際表單定義；本次不建立業務 schema 或表單元件。錯誤樹可保存在元件的 React 狀態，由畫面決定顯示方式。

## Server 與非同步驗證

Server 端使用 `const t = await getTranslations("validation")`（從 `next-intl/server` 引入），再傳入相同共用函式。未使用 React Context 的環境可用 next-intl 的 translator 建立方式提供函式，不在共用工具中讀取 Hooks 或請求狀態。

schema 有非同步 refine／transform 時，沿用原生 `await schema.safeParseAsync(input, { error })`，不改用同步驗證。

## 訊息對照

| zod issue | 共用訊息 |
| --- | --- |
| `invalid_type` 且輸入為 `undefined` | `required` |
| 其他 `invalid_type` | `invalidType` |
| `invalid_format` | `invalidFormat` |
| 字串 `too_small`／`too_big` | `stringMinimum`／`stringMaximum`；固定長度則為 `stringLength` |
| 數值 `too_small`／`too_big` | `numberMinimum`／`numberMaximum`；排除邊界時為 `numberGreaterThan`／`numberLessThan` |
| 其他 issue（含未自訂訊息的 refine、陣列長度與選項錯誤） | `unknown` |

數值含 number、int、bigint，限制值轉成字串插值，避免 bigint 轉 number 的精度遺失。字串長度依 zod 原生計數，不另定義可見字元或中文字數規則。

共用層不自動 trim、coerce，也不把所有空字串視為必填錯誤；欄位是否允許空白由 schema 決定。需要特定必填文字時，於欄位規則的 `error` 參數傳入 `t("required")`。schema 層自訂訊息優先於本次 per-parse error map，後續自訂訊息仍須由語系檔讀取。

## 錯誤保留與目前邊界

直接保留 `z.treeifyError` 的原生結構，不自行轉成點號路徑、不壓平成單一字串、不丟棄根層或同一欄位的其他錯誤。schema 有 union 等複合規則時，錯誤展開方式依 zod 原生行為；完整 code／path 仍可從 `result.error.issues` 取得。

未加入業務 schema、表單套件、Redux 表單狀態、API 驗證整合、錯誤 UI 或欄位顯示時機政策。API 錯誤與表單驗證保持不同的訊息來源。

## 關聯文件

- [前端狀態管理]
- [前端語系]
- [zod 訊息自訂]
- [zod 錯誤整理]

[前端狀態管理]: ../state-management.md#表單
[前端語系]: ../localization.md#表單驗證訊息
[zod 訊息自訂]: https://zod.dev/error-customization
[zod 錯誤整理]: https://zod.dev/error-formatting
