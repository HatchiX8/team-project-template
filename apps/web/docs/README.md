# Web 文件導覽

> 說明 Web 規範、開發設定與共用能力接線、排錯文件的位置與建議閱讀順序。
>
**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

## 適用範圍

適用於 `apps/web/docs` 與 Web 開發交接。專案整體目標、共同規範及開發流程見[專案文件導覽]。

本導覽只整理文件位置與用途，不新增實作規則。每份文件是否可作為正式依據，以該文件自身的核准狀態為準；放在 `setup/` 不代表內容尚未核准，留在本層也不代表自動核准。

## 文件分類

| 位置 | 用途 |
| --- | --- |
| 本層規範文件 | 架構、責任、流程與應遵守的技術約定 |
| `setup/` | 開發環境設定、共用工具接線、使用方式與目前實作邊界 |
| `troubleshooting/` | 問題現象、已確認的證據與排除方式 |

### 架構與開發規範

| 文件 | 用途 |
| --- | --- |
| [前端架構] | 資料夾責任、引用方向、頁面區塊與 Redux 放置位置 |
| [前端元件規範] | 元件分類、資料來源、樣式與文字規則 |
| [前端 RWD 設計規範] | 電腦優先設計、尺寸與切換條件、手機情境待確認事項 |
| [共用 UI 元件目錄] | 開發 UI 前的查找入口、可引用元件與規劃中候選項目 |
| [前端狀態管理] | React／Redux 狀態、API 呼叫及表單責任 |
| [前端路由] | 頁面清單、登入與權限導頁規則 |
| [前端語系] | 語系文字、錯誤訊息、驗證訊息與日期顯示規範 |
| [前端測試] | 自動化測試範圍、工具與測試檔位置 |

### 開發設定與共用能力接線

| 文件 | 用途 |
| --- | --- |
| [前端環境設定] | 三份環境範例、開發 `/api` 代理與正式建置注意事項 |
| [前端樣式設定] | Tailwind／PostCSS、全域樣式入口與配色 |
| [前端 HTTP Client] | 共用 axios、回應拆封、錯誤型別與登入整合邊界 |
| [Redux 基礎接線] | Store factory、Provider 與 Typed Hooks |
| [語系基礎接線] | next-intl 的 Server／Client 入口與錯誤訊息備援 |
| [日期處理基礎接線] | dayjs 顯示設定、空值與無效日期處理 |
| [驗證基礎接線] | zod 繁體中文訊息與原生錯誤整理 |
| [根路由狀態頁] | loading、error、not-found 與 Provider／錯誤邊界 |

### 排錯

| 文件 | 用途 |
| --- | --- |
| [前端建置排錯] | 範本頁面型別問題、Turbopack CSS 子程序與重建方式 |

## 建議閱讀順序

1. 初次設定環境：先讀專案[開發指南]，再讀[前端環境設定]與[前端樣式設定]。
2. 準備功能開發：先讀[前端架構]、[前端元件規範]與[前端狀態管理]；開發 UI 前閱讀[前端 RWD 設計規範]並查閱[共用 UI 元件目錄]，再依功能需要查閱路由、語系與各項接線文件。
3. 準備驗證：閱讀[前端測試]；發生建置問題時查閱[前端建置排錯]。

## 目前限制的來源

- [前端測試：目前限制]：Vitest 與測試指令的建置狀態。
- [HTTP Client：登入契約缺口]：登入／換票契約及目前 401 處理邊界。
- 各接線文件的「目前邊界」或對應章節：已接入的共用能力與尚未加入的功能。

此處只導向原始說明，不把文件中的規劃視為已實作，本輪文件已依工程師要求改為草稿。

## 關聯文件

- [專案文件導覽]
- [開發指南]

[專案文件導覽]: ../../../docs/project/README.md
[開發指南]: ../../../docs/project/development.md
[前端架構]: ./architecture.md
[前端元件規範]: ./components.md
[前端 RWD 設計規範]: ./responsive-design.md
[共用 UI 元件目錄]: ../src/components/common/README.md
[前端狀態管理]: ./state-management.md
[前端路由]: ./routing.md
[前端語系]: ./localization.md
[前端測試]: ./testing.md
[前端環境設定]: ./setup/environment.md
[前端樣式設定]: ./setup/styling.md
[前端 HTTP Client]: ./setup/http-client.md
[Redux 基礎接線]: ./setup/redux-store.md
[語系基礎接線]: ./setup/intl-setup.md
[日期處理基礎接線]: ./setup/date-time.md
[驗證基礎接線]: ./setup/validation.md
[根路由狀態頁]: ./setup/route-status.md
[前端建置排錯]: ./troubleshooting/build.md
[前端測試：目前限制]: ./testing.md#目前限制
[HTTP Client：登入契約缺口]: ./setup/http-client.md#登入與換票擴充

## 本輪 Web 清洗結果

首頁已精簡，元件展示移至 /examples；/page-template 與 `/page-template/[id]` 保持空白。Feature 與 Block 範本補上本機資料、api 型別及純呈現元件，不新增 Server API。

HTTP 清除檔案傳輸能力，保留 JSON、授權、錯誤及取消。framer-motion 保留但未使用。全域保留語意色彩與淺色設定，展示排版由頁面負責。畫面文字使用 next-intl，僅提供 zh-TW。apps/web/ 內既有 Markdown 全部改為草稿；已確認決策及原有未決事項仍保留。

範本複製與分層見 [Feature 範例] 與 [Block 範例]。範例資料只供教學，不能作為真實登入或人員 API 的替代。

[Feature 範例]: ../src/features/module-template/README.md
[Block 範例]: ../src/app/page-template/_block/block-template/README.md
