# 前端語系

> 定義 `apps/web` 畫面文字與錯誤訊息的存放方式、語系檔命名與錯誤代碼對照規則，讓日後加入其他語言時不需修改元件。
>
**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

## 適用範圍

適用於 `apps/web` 所有顯示給使用者的文字，包含畫面文字與錯誤訊息。API 錯誤格式見[共用規範：錯誤處理]；日期顯示格式見[共用規範：日期與時間]。

## 支援語言

| 語言     | 語系檔       | 階段               |
| -------- | ------------ | ------------------ |
| 繁體中文 | `zh-TW.json` | 第一階段，固定使用 |
| 英文     | `en.json`    | 尚未提供，後續依新專案需求決定 |

- 第一階段畫面固定使用繁體中文。
- 語系檔名稱使用國際通用的語言代碼。
- 語系檔放在 `src/config/locales/`，例如 `src/config/locales/zh-TW.json`。

## 畫面文字

- 畫面文字（按鈕、標題、提示等）必須寫在語系檔，禁止直接寫死在元件中。
- 使用 next-intl 依 key 讀取語系檔文字。

## 錯誤訊息

### 依錯誤代碼對照

**規則**

前端必須依 API 回傳的錯誤 `code` 從語系檔的 `error` 區塊取得訊息；對照不到的 `code` 必須顯示固定文字「系統發生錯誤，請稍後再試」（key：`error.UNKNOWN`）。

**說明**

錯誤訊息放在語系檔，日後在 `en.json` 加入相同 key 即可支援英文。錯誤 `code` 清單以各模組的 [API Contract] 為準；API Contract 定義新的 `code` 時，須同步補入語系檔。

**範例**

```json
// zh-TW.json
{
  "error": {
    "USER_NOT_FOUND": "找不到人員",
    "UNKNOWN": "系統發生錯誤，請稍後再試"
  }
}
```

```ts
// 依 code 取得訊息；對照不到時改用 error.UNKNOWN
const message = t.has(`error.${code}`)
  ? t(`error.${code}`)
  : t("error.UNKNOWN");
```

## 表單驗證訊息

依工程師確認的共用方案：

- 通用驗證訊息放在語系檔的 `validation` 區塊，提供必填、型別、格式、字串長度、數值限制與通用備援訊息。
- 使用 zod 原生 `safeParse` 與 `z.treeifyError()`，保留完整巢狀欄位、陣列位置與同一位置的多筆錯誤；不在共用層選取第一筆或丟棄錯誤。
- 後續業務 schema 自訂訊息也須由語系檔提供；未專門對照的 issue 使用 `validation.unknown`，不混用 API 的 `error.UNKNOWN`。
- 表單值、驗證錯誤與送出中狀態仍留在元件內的 React 狀態，不加入表單套件或 Redux 表單狀態。

使用方式與訊息對照範圍見[驗證基礎接線]。

## 日期顯示

畫面顯示日期時間使用 `YYYY/MM/DD HH:mm`，以 dayjs 處理，依[共用規範：日期與時間]。

本次工程師確認的共用顯示規則如下：

- 日期時間一律轉為 `Asia/Taipei` 顯示，不跟隨使用者裝置時區。
- 空值顯示 `—`；共用工具將 `null`、`undefined`、空字串與純空白字串視為空值，文字放在語系檔 `common.emptyValue`。
- 非空但無效的日期時間回報錯誤，由畫面處理，不當作空值或自動替換成目前時間。
- API 日期時間必須帶時區；共用顯示工具不猜測缺少時區的字串。

共用工具與使用方式見[日期處理基礎接線]。

## 未來規劃

本輪只保留 zh-TW，不新增語言切換。後續語言來源與切換流程由新專案另行設計；本範本不提供外部登入服務的語言偵測。

## 關聯文件

- [共用規範]：錯誤處理、日期與時間
- [API Contract]：錯誤 `code` 來源
- [前端狀態管理：呼叫 API]
- [前端元件規範]

[共用規範：錯誤處理]: ../../../docs/project/conventions.md#錯誤處理
[共用規範：日期與時間]: ../../../docs/project/conventions.md#日期與時間
[API Contract]: ../../../docs/api-contracts/README.md
[驗證基礎接線]: ./setup/validation.md
[日期處理基礎接線]: ./setup/date-time.md
[共用規範]: ../../../docs/project/conventions.md
[前端狀態管理：呼叫 API]: ./state-management.md#呼叫-api
[前端元件規範]: ./components.md

## 展示與範例文字

首頁使用 home、獨立展示頁使用 examples、Feature 與 Block 範例分別使用 moduleTemplate／blockTemplate。標題、欄位、提示與本機示例名稱都由 next-intl 讀取；固定日期僅為日期輸入示意值。已移除無使用端的 routeStatus.authChecking，保留通用驗證、API 錯誤碼與換票擴充文案。
