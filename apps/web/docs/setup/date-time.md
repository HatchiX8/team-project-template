# 日期處理基礎接線

> 說明 Web 的 dayjs 共用入口、顯示設定與空值／無效日期處理。
>
> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

## 適用範圍

本文件記錄實作與使用方式。顯示政策依[前端語系]，API 時間格式依[共用規範]，環境時區依[環境設定]。

## 檔案責任

| 檔案 | 責任 |
| --- | --- |
| `src/config/date-time.ts` | `DISPLAY_TIME_ZONE` 與 `DATE_TIME_FORMAT` |
| `src/lib/date-time/index.ts` | 初始化 dayjs plugin，提供 `formatDateTime` |
| `src/config/locales/zh-TW.json` | `common.emptyValue` 空值文字 |
| `src/config/i18n/request.ts` | 與日期工具共用顯示時區常數 |

## 使用方式

Server／Client Component 都能使用，不依賴 React Hooks、瀏覽器 API 或目前系統時間：

```ts
import { formatDateTime } from "@/lib/date-time";

formatDateTime("2026-10-06T14:30:00+08:00"); // 2026/10/06 14:30
formatDateTime("2026-10-06T06:30:00Z");      // 2026/10/06 14:30
formatDateTime(null);                       // —
```

也可從 `@/lib` 引用同一個函式。元件應使用此入口，不另外設定 plugin 或自行格式化 API 時間。

## 輸入與錯誤

- 輸入型別為 `string | null | undefined`，只處理 API 日期時間，不接受 Unix 數值、Date 物件或純日期字串。
- 日期字串使用 `YYYY-MM-DDTHH:mm`，可帶 `:ss` 及其小數秒；結尾必須有 `Z` 或 `±HH:mm`。例如 `2026-10-06T06:30:00.123Z`。
- 字串前後空白會移除；`null`、`undefined`、空字串與純空白字串回傳語系檔中的 `—`。
- 無效年月日、溢位時間、缺少時區或不符合格式的非空字串，拋出 `RangeError`。例如 `2026-02-30T14:30:00+08:00` 不會被進位成 3 月。
- 呼叫端處理錯誤；例外訊息供工程師診斷，畫面不得直接顯示。需要通用錯誤提示時可沿用既有 `error.UNKNOWN`，本次不新增提示元件或錯誤畫面。

先嚴格驗證原始日期時間，再依輸入的 offset 解析實際時間點，最後轉成 `Asia/Taipei` 並以 `YYYY/MM/DD HH:mm` 顯示。秒數不顯示、不四捨五入到下一分鐘。

## 目前邊界

不設定 dayjs 全域預設時區，不改 API 原始值，不處理資料庫寫入、業務日期計算、排程、相對時間或日期選擇器。此入口不是完整 ISO 8601 通用解析器，不涵蓋週日期、序數日期與其他縮寫格式。

## 關聯文件

- [前端語系]
- [共用規範]
- [環境設定]
- [Day.js 時區轉換]
- [Day.js 嚴格驗證]

[前端語系]: ../localization.md#日期顯示
[共用規範]: ../../../../docs/project/conventions.md#日期與時間
[環境設定]: ../../../../docs/project/environments.md#服務及選用能力
[Day.js 時區轉換]: https://day.js.org/docs/en/timezone/converting-to-zone
[Day.js 嚴格驗證]: https://day.js.org/docs/en/parse/is-valid
