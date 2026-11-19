# Toast

**文件狀態：已核准。** 依工程師本次指示恢復；已核對本輪僅變更草稿狀態及狀態說明，原有未決與驗收狀態不變。

說明 `@/components/common/toast` 的提示外觀與 props；全站通知由 `useToast` 整合。

> 本文件移置原共用目錄的元件說明，不變更既有核准與驗收狀態。

## 使用說明

Client Component，只呈現通知，不呼叫 API、不讀寫 Redux，也不管理佇列與計時。全站計時與 Redux 在 `components/layout/toast-host`，功能端透過 `useToast` 呼叫，見[操作回饋使用說明]。

| Props | 能力 |
| --- | --- |
| `kind` | 必填 `success`／`error`；使用對應狀態色，分別提供 `status`／`alert` 語意 |
| `message` | 必填；使用端提供的已翻譯文字 |
| `closeLabel` | 必填；關閉按鈕及可及名稱 |
| `onDismiss` | 必填；通知使用端關閉此提示 |

以下為純顯示元件的 Client Component 使用片段；`message` 與 `t("close")` 均為使用端已翻譯文字，`dismiss` 由容器提供：

```tsx
import { Toast } from "@/components/common/toast";

<Toast
  kind="success"
  message={message}
  closeLabel={t("close")}
  onDismiss={dismiss}
/>;
```

一般功能頁面應使用 `useToast` 觸發全站提示，無須自行掛載 ToastHost。元件只負責外觀；成功與失敗提示的計時、錯誤碼翻譯及主動取消請求的處理均由整合層負責。文字遵守語系規範，不包含 Token 或敏感資料。

## 關聯文件

- [共用 UI 元件目錄]：元件清單與公開入口。
- [前端元件規範]：元件責任、樣式與語系規則。

[共用 UI 元件目錄]: ../README.md
[前端元件規範]: ../../../../docs/components.md

[操作回饋使用說明]: ../../../lib/feedback/README.md
