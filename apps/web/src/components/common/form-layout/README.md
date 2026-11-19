# Form Layout

> 不含業務規則的欄位標籤、錯誤、提示與內容彈窗；由專案頁面原有 UI 搬移而來。
>
**文件狀態：已核准。** 依工程師本次指示恢復；已核對本輪僅變更草稿狀態及狀態說明，原有未決與驗收狀態不變。

## 適用範圍

供頁面區塊與 Feature 組合表單；不呼叫 API、不讀寫 Redux、不引用業務語系或其他 Feature。

## 使用方式

公開入口為 `@/components/common/form-layout`。所有文字由使用端翻譯後傳入。

| 匯出         | Props 與用途                                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| `Field`      | `label`、`children`、選填 `required`／`requiredLabel`；提供包住單一控制項的標籤。必填時由使用端傳入標示文字       |
| `Errors`     | `id`、選填 `messages`；逐筆顯示錯誤，無錯誤時不渲染                                                               |
| `Notice`     | `children`；顯示帶有 `role="status"` 的提示                                                                       |
| `FormDialog` | `title`、`children`、`onClose`；掛載時開啟原生 modal dialog，Esc 呼叫關閉事件，卸載時還原觸發元素焦點；遮罩不關閉 |

`FormDialog` 的開關由使用端以條件渲染管理；表單、取消／送出按鈕與資料驗證皆由使用端提供。確認操作仍使用 [ConfirmDialog]。

另匯出原有的 `linkClass`、`dangerLinkClass`、`outlineClass`、`dangerOutlineClass` 與 `textareaClass`，供尚無對應變體的文字操作及多行欄位沿用同一外觀。

## 關聯文件

- [共用 UI 元件目錄]：可引用元件與登錄狀態。
- [ConfirmDialog]：操作確認視窗。

[共用 UI 元件目錄]: ../README.md
[ConfirmDialog]: ../confirm-dialog/README.md
