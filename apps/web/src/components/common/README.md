# 共用 UI 元件目錄

> 開發 UI 前先查閱本目錄，確認有哪些共用元件可引用，以及適用情境與公開入口。
>
**文件狀態：已核准。** 依工程師本次指示恢復；已核對本輪僅變更草稿狀態及狀態說明，原有未決與驗收狀態不變。

## 適用範圍

本目錄集中登錄 `apps/web/src/components/common` 中不含商業語意的基礎 UI 元件，供工程師與 Agent 查找。版面元件位於 `components/layout`，Feature 與頁面區塊的分類見[前端元件規範]。

## 優先查找與引用流程

1. 新增或修改 UI 前，先讀本目錄，以元件名稱、中文關鍵字與使用情境查找。
2. 找到「已實作可引用」的項目後，閱讀對應元件文件與實際匯出入口，確認 props、支援狀態及限制；符合需求時優先引用，不另做相同元件。
3. 元件能力不足時，先評估是否適合擴充既有元件，保留既有使用端行為；僅名稱相同不代表適用，不應將業務邏輯加入基礎 UI。
4. 找不到適用元件時，依[前端元件規範]判斷放置位置。在本次授權範圍內才可新增或擴充；超出範圍時先回報缺口。
5. 新增、修改、搬移或移除共用元件時，同步更新本目錄的能力、引用入口與限制，避免文件與實作脫節。

「規劃中」只表示候選需求，不能 import，也不代表已定案的 props 或開發順序。本目錄沒有列出的元件，須核對實際檔案後再判斷，不猜測路徑或匯出名稱。

## 已實作可引用

| 名稱 | 搜尋關鍵字 | 狀態 | 使用情境 | 公開 import 路徑 |
| --- | --- | --- | --- | --- |
| [Button] | 按鈕、青綠、漸層、操作、停用 | 已實作可引用；未正式驗收 | 不含商業邏輯的操作按鈕，支援 primary／danger | `@/components/common/button`（具名匯出 `Button`、`ButtonProps`） |
| [SubmitButton] | 提交、處理中、防重複、loading | 已實作可引用；未正式驗收 | 將提交狀態呈現在按鈕 | `@/components/common/submit-button`（`SubmitButton`、`SubmitButtonProps`） |
| [ConfirmDialog] | 對話框、刪除、確認、取消 | 已實作可引用；未正式驗收 | 使用者明確確認後執行操作，可指定確認按鈕 variant | `@/components/common/confirm-dialog`（`ConfirmDialog`、`ConfirmDialogProps`） |
| [Toast] | 通知、成功、失敗、提示 | 已實作可引用；未正式驗收 | 操作結果顯示；全站接入請用 useToast | `@/components/common/toast`（`Toast`、`ToastProps`） |
| [Input] | 輸入框、文字輸入、欄位、下拉選單、選擇、日期 | 已實作可引用；未正式驗收 | 表單的單行文字、單選下拉與日期輸入 | `@/components/common/input`（`TextInput`、`SelectInput`、`DateInput` 及對應 `Props`） |
| [Table] | 表格、資料列、欄位、空資料、載入 | 已實作可引用；未正式驗收 | 使用端提供欄位與資料的表格呈現 | `@/components/common/table`（`Table`、`TableProps`、`TableColumn`） |
| [Pagination] | 分頁、頁碼、總筆數、每頁筆數 | 已實作可引用；未正式驗收 | 使用端控制頁碼、總筆數與切換事件的分頁列 | `@/components/common/pagination`（`Pagination`、`PaginationProps`、`PaginationLabels`） |
| [FormLayout] | 表單、標籤、必填、錯誤、提示、內容彈窗 | 已實作可引用；未正式驗收 | 透過 props 組合欄位、錯誤訊息、提示與原生內容彈窗 | `@/components/common/form-layout`（`Field`、`Errors`、`Notice`、`FormDialog`） |

## 每個已實作元件的登錄內容

| 欄位 | 必須記錄的內容 |
| --- | --- |
| 名稱與搜尋關鍵字 | 實際元件名稱、中文名稱與常見需求用語 |
| 狀態 | 明確區分已實作可引用與規劃中；實作狀態不代表已驗收 |
| 使用情境 | 適合處理的需求，以及不適合的情境 |
| 引用方式 | 實際存在的公開 import 路徑與匯出名稱 |
| 元件文件 | 連結各元件資料夾的 `README.md`，詳細 props、使用方式與限制在該處維護 |

詳細 props、外觀、使用範例及限制放在各元件資料夾的 `README.md`；本目錄只維護摘要、公開入口與文件連結，不重複列出完整內容。共用 UI 的資料來源、樣式與語系要求沿用[前端元件規範]。

## 關聯文件

- [前端元件規範]：元件分類、props、資料來源、樣式與畫面文字規則。
- [Web 文件導覽]：前端文件與共用能力的閱讀入口。

[前端元件規範]: ../../../docs/components.md
[Web 文件導覽]: ../../../docs/README.md
[Button]: ./button/README.md
[SubmitButton]: ./submit-button/README.md
[ConfirmDialog]: ./confirm-dialog/README.md
[Toast]: ./toast/README.md
[Input]: ./input/README.md
[Table]: ./table/README.md
[Pagination]: ./pagination/README.md
[FormLayout]: ./form-layout/README.md
