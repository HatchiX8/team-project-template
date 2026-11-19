# ConfirmDialog

**文件狀態：已核准。** 依工程師本次指示恢復；已核對本輪僅變更草稿狀態及狀態說明，原有未決與驗收狀態不變。

說明 `@/components/common/confirm-dialog` 的受控確認視窗，適用於需要使用者明確確認的操作。

> 本文件移置原共用目錄的元件說明，不變更既有核准與驗收狀態。

## 使用說明

Client Component，採原生 modal dialog；不呼叫 API、不讀寫 Redux。所有顯示文字與 callback 由 props 提供。

| Props | 能力 |
| --- | --- |
| `open` | 必填 boolean；由使用端控制開關 |
| `title`、`description` | 必填；已翻譯的標題與說明 |
| `cancelLabel`、`confirmLabel` | 必填；已翻譯的按鈕文字 |
| `confirmVariant` | 選填 `primary`／`danger`，預設 `primary`；只套用到確認按鈕，取消按鈕維持原樣 |
| `onCancel`、`onConfirm` | 必填；使用端 callback 必須同步將 `open` 改為 false |

以下為使用端 Client Component 內的片段；`t` 由 `useTranslations("feedback")` 取得，`deleteItem` 為功能端已處理錯誤的提交函式：

```tsx
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";

const [deleteOpen, setDeleteOpen] = useState(false);

<ConfirmDialog
  open={deleteOpen}
  title={t("deleteTitle")}
  description={t("deleteDescription")}
  cancelLabel={t("cancel")}
  confirmLabel={t("confirmDelete")}
  confirmVariant="danger"
  onCancel={() => setDeleteOpen(false)}
  onConfirm={() => {
    setDeleteOpen(false);
    void deleteItem();
  }}
/>;
```

開啟時焦點放在取消，Esc／取消可關閉，點遮罩不關閉；關閉後由瀏覽器還原焦點。明確確認時先同步關閉原生視窗再呼叫 `onConfirm`，同一視窗不能連續確認兩次；使用端仍須將受控 `open` 改為 false。

目標資料由使用端局部狀態保存。callback 不代管非同步錯誤；實際操作須自行捕捉，不能留下未處理的 Promise rejection。提交須搭配 `useSubmission`，並於成功後重新取得受影響列表，見[操作回饋使用說明]。

紅色確認按鈕透過 [Button] 的 danger variant 實作，包含 Hover／Pressed；未傳入時維持綠色。初始焦點仍在取消，不改變視窗關閉與確認流程。

## 關聯文件

- [共用 UI 元件目錄]：元件清單與公開入口。
- [前端元件規範]：元件責任、樣式與語系規則。

[共用 UI 元件目錄]: ../README.md
[前端元件規範]: ../../../../docs/components.md

[操作回饋使用說明]: ../../../lib/feedback/README.md

[Button]: ../button/README.md
