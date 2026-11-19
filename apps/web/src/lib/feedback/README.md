# 共用操作回饋

**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

Client Component 可使用提交 hook 與 Toast，搭配共用按鈕及確認視窗。正式互動約定見[共用操作回饋規範]；本文件說明現有入口，不代表業務頁面已接入或正式驗收。

## 入口與責任

| 入口 | 用途 |
| --- | --- |
| `@/lib/feedback/use-submission` | `useSubmission()`：局部提交鎖與 `isPending` |
| `@/lib/feedback/use-toast` | `useToast()`：明確觸發成功、失敗及關閉提示 |
| `@/components/common/submit-button` | `SubmitButton`：接收狀態及語系文字，提交中停用 |
| `@/components/common/confirm-dialog` | `ConfirmDialog`：受控的確認視窗 |
| `@/components/common/toast` | `Toast`：純顯示元件，不直接讀寫 Redux |
| `@/components/layout/toast-host` | `ToastHost`：已掛在 Root Layout 的 StoreProvider 內，管理顯示與計時 |

Toast 狀態由 `src/store/feedback.ts` 管理，不持久化；提交與視窗開關留在使用端局部狀態。不需額外掛載 ToastHost，也不在 axios interceptor 自動提示。

## 提交與結果提示

以下為 Client Component 內的整合片段，`save`、`reloadList` 是功能端的 API／列表操作；`t` 由 `useTranslations("feedback")` 取得，業務文字可改由所屬模組語系提供。

```tsx
import { useTranslations } from "next-intl";
import { useSubmission } from "@/lib/feedback/use-submission";
import { useToast } from "@/lib/feedback/use-toast";
import { SubmitButton } from "@/components/common/submit-button";

const t = useTranslations("feedback");
const { isPending, run } = useSubmission();
const toast = useToast();

async function handleSave() {
  try {
    const result = await run(async () => {
      await save();
      toast.success(t("success"));
      // 寫入已成功；列表更新失敗獨立處理，不誤報為儲存失敗。
      try {
        await reloadList();
      } catch (error) {
        toast.error(error);
      }
    });
    if (result.status === "busy") return;
  } catch (error) {
    toast.error(error);
  }
}

// 一般操作按鈕指定 button；表單 onSubmit 另接 handleSave 並 preventDefault。
<SubmitButton
  type="button"
  isPending={isPending}
  pendingLabel={t("pending")}
  onClick={() => void handleSave()}
>
  {saveLabel}
</SubmitButton>;
```

- `run(operation)` 成功回傳 `{ status: "success", value }`；同一實例已有操作時回傳 `{ status: "busy" }`，不執行第二個 operation。`value` 可為 `undefined`，故應判斷 `status`。
- 錯誤原樣 reject；使用端必須捕捉。`finally` 釋放鎖，已卸載時不更新 React 狀態。此 hook 不會自動取消請求或阻擋跨頁、跨分頁及其他 hook 實例。
- 按鈕的 props 與提交中呈現見 [SubmitButton]；提交鎖仍由上述 hook 管理。
- `toast.success(message)` 接收使用端已翻譯的文字，回傳通知 ID；成功提示 3 秒後關閉，也可呼叫 `toast.dismiss(id)`。
- `toast.error(error)` 使用既有 HttpError 正規化及語系錯誤碼對照，未知錯誤用 `error.UNKNOWN`；不顯示原始 message、stack 或 API 回應原文。主動取消請求不顯示提示，也不視為成功。
- 失敗提示不自動關閉；由使用者或 `toast.dismiss(id)` 關閉。文字不要包含 Token 或敏感資料。

## 刪除確認

確認視窗的 props、原生 dialog 行為與 TSX 使用方式見 [ConfirmDialog]。功能端的 `onConfirm` 須同步將 `open` 改為 false，再執行已處理錯誤的提交函式；以 `useSubmission` 防止重複操作，成功後重新取得受影響列表。

視窗、提交按鈕與 Toast 外觀皆只接收 props，不呼叫 API、不讀寫 Redux。提示外觀與 props 見 [Toast]；全站提示仍使用本文件的 `useToast`，不自行建立佇列或計時。

## 關聯文件

- [共用操作回饋規範]：互動約定及與列表更新的分工。
- [狀態管理]：局部狀態與 Redux Toast 的責任。
- [共用 UI 元件目錄]：公開元件與引用方式。

[共用操作回饋規範]: ../../../docs/components.md#共用操作回饋
[狀態管理]: ../../../docs/state-management.md#操作回饋狀態
[共用 UI 元件目錄]: ../../components/common/README.md

[SubmitButton]: ../../components/common/submit-button/README.md
[ConfirmDialog]: ../../components/common/confirm-dialog/README.md
[Toast]: ../../components/common/toast/README.md
