# 應用設定

**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

放置應用程式執行期間使用的環境變數映射、常數與路由設定。

Next.js、TypeScript、ESLint 等工具設定仍保留在 `apps/web` 根目錄。

## 語系設定

- `i18n/config.ts`：第一階段固定語系 `zh-TW`。
- `i18n/request.ts`：next-intl 的 Server 設定入口。
- `locales/zh-TW.json`：畫面文字與錯誤訊息。

使用方式見[前端語系基礎接線]，正式規則見[前端語系]。

## 日期設定

`date-time.ts` 統一顯示時區與日期時間格式；next-intl 也引用相同的時區常數。使用方式見[日期處理基礎接線]。

[前端語系基礎接線]: ../../docs/setup/intl-setup.md
[前端語系]: ../../docs/localization.md
[日期處理基礎接線]: ../../docs/setup/date-time.md

## 保留範圍

本範本只保留通用設定、admin 人員管理能力判斷與語系；原報修狀態、類型及售服選單設定已移除。
