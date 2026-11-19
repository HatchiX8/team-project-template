# 前端語系基礎接線

> 說明 next-intl 的設定入口、Server／Client 使用方式與錯誤訊息備援，供後續功能接入。
>
> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

## 適用範圍

本文件記錄目前基礎實作。正式規則以[前端語系]與[前端架構]為準，第一階段固定使用 `zh-TW`。

## 檔案責任

| 檔案 | 責任 |
| --- | --- |
| `src/config/i18n/config.ts` | 固定語系常數 |
| `src/config/i18n/request.ts` | Server 請求層級的 locale 與 messages |
| `src/config/locales/zh-TW.json` | 首頁範本文字與 `error.UNKNOWN` |
| `next.config.ts` | 指定 next-intl 設定路徑，保留既有 `/api` 開發代理 |
| `src/app/layout.tsx` | 設定 HTML 語言、掛載 `NextIntlClientProvider`，沿用 Redux Provider |
| `src/lib/i18n/error-message.ts` | 依錯誤 code 取文字，找不到時使用 `UNKNOWN` |

Root Layout 保留 Server Component；Provider 從 Server 設定繼承語系與訊息，讓 Client Component 使用 Context。原有網址不加語系前綴。

請求設定明確提供 `Asia/Taipei` 時區，避免 next-intl 依執行環境推測而產生 `ENVIRONMENT_FALLBACK` 警告；這不替代既有 dayjs 日期顯示規範。

## Server Component

非同步元件使用 `getTranslations`，首頁已依此接入：

```tsx
import { getTranslations } from "next-intl/server";

export default async function Page() {
  const t = await getTranslations("home");
  return <h1>{t("title")}</h1>;
}
```

## Client Component

在既有 Client Component 中使用 `useTranslations`，不需自行匯入 JSON 或再次掛載 Provider：

```tsx
"use client";

import { useTranslations } from "next-intl";

export default function Heading() {
  const t = useTranslations("home");
  return <h1>{t("title")}</h1>;
}
```

## 錯誤訊息備援

使用 `error` namespace 的 translator，交給共用函式處理：

```tsx
import { useTranslations } from "next-intl";
import { getErrorMessage } from "@/lib/i18n/error-message";

// Client Component 內：
const t = useTranslations("error");
const message = getErrorMessage(t, errorCode);
```

Server 端改用 `const t = await getTranslations("error")`，其餘相同。

有對應 code 時使用其文字；未知、空白或不符合大寫英文與底線規範的 code，回傳 `error.UNKNOWN` 的「系統發生錯誤，請稍後再試」。先以 `t.has` 確認，避免未知 code 觸發 next-intl 缺字錯誤。

此函式僅處理 API 錯誤碼的顯示備援，不吞掉一般語系 key 缺漏，也不在 axios 攔截器內翻譯訊息。後續業務 code 須依已確認的 API Contract 加入語系檔；目前未加入範例業務 code。

## 目前邊界

未加入英文、語言切換、語系路由、外部提供者或瀏覽器語言偵測、Cookie 儲存與業務功能。日期仍依現有規範使用 dayjs，本次不建立日期格式化能力。

## 關聯文件

- [前端語系]
- [前端架構]
- [next-intl 官方接線指引]

[前端語系]: ../localization.md
[前端架構]: ../architecture.md
[next-intl 官方接線指引]: https://next-intl.dev/docs/getting-started/app-router
