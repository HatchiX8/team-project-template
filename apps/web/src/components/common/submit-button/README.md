# SubmitButton

**文件狀態：已核准。** 依工程師本次指示恢復；已核對本輪僅變更草稿狀態及狀態說明，原有未決與驗收狀態不變。

說明 `@/components/common/submit-button` 的提交狀態呈現，適用於表單或非同步操作。

> 本文件移置原共用目錄的元件說明，不變更既有核准與驗收狀態。

## 使用說明

沿用 [Button] 的外觀與 props，新增 `isPending` 與 `pendingLabel`。提交中停用並顯示處理中文字，`type` 預設為 `submit`。

| Props | 能力 |
| --- | --- |
| `isPending` | 必填 boolean；與原生 `disabled` 任一為 true 即停用，並設定 `aria-busy` |
| `pendingLabel` | 必填；提交中的語系文字 |
| `children` | 非提交中顯示的內容 |
| 其餘 Button props | 沿用 [Button]；表單外操作可指定 `type="button"` |

以下片段位於 Client Component；`t` 由 `useTranslations("feedback")` 取得，`saveLabel` 為使用端已翻譯文字，`isPending` 由 `useSubmission` 提供：

```tsx
import { SubmitButton } from "@/components/common/submit-button";

<SubmitButton
  type="button"
  isPending={isPending}
  pendingLabel={t("pending")}
  onClick={() => void handleSave()}
>
  {saveLabel}
</SubmitButton>;
```

按鈕自身不管理提交鎖，不保證防止重複送出，也不處理 API 或錯誤。使用端須配合 `useSubmission` 並捕捉非同步錯誤；完整 hook 與列表重取範例見[操作回饋使用說明]。

元件不讀取 Redux 或 API；可由 Server 或 Client Component 引用，包含事件的使用方式須位於 Client 端。所有文字由 props 提供並遵守語系規範。

## 關聯文件

- [共用 UI 元件目錄]：元件清單與公開入口。
- [前端元件規範]：元件責任、樣式與語系規則。

[共用 UI 元件目錄]: ../README.md
[前端元件規範]: ../../../../docs/components.md

[Button]: ../button/README.md
[操作回饋使用說明]: ../../../lib/feedback/README.md
