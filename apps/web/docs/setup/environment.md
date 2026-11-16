# 前端環境設定

> 說明 `apps/web` 的環境檔使用方式、開發環境 API 代理與正式建置注意事項，讓前端依相同設定啟動與串接 Server。
>
> **文件狀態：已核准。** 2026-11-04 依工程師決策補上 `NEXT_PUBLIC_LINE_ADD_FRIEND_URL`，同日工程師重新核准。

## 適用範圍

適用於 `apps/web` 的三份環境範例與 `next.config.ts`。環境用途、變數定義、LINE 測試帳號與 HTTPS 通道見[專案環境設定]；系統請求路徑與部署架構見[系統架構]。

## 環境檔

| 環境 | 範例檔 | 實際環境檔 |
| --- | --- | --- |
| Development | `.env.development.example` | `.env.development` |
| Test | `.env.test.example` | `.env.test` |
| Production | `.env.production.example` | `.env.production` |

- 上述檔案皆位於 `apps/web`。
- 三份 `.example` 只放示意值；實際 `.env` 檔與憑證不得提交。
- 使用各環境對應的 `NODE_ENV`，不要為啟用代理而將正式建置設定成 `development`。

## 本機開發

Development 的 Web 位址為 `http://localhost:9994`，Server 位址為 `http://localhost:9995`。Redis／MySQL 的本機連接埠分別為 `9996`／`9997`，完整服務位址見[專案環境設定]。

### 建立環境檔

在 Repository 根目錄將 `apps/web/.env.development.example` 複製為 `apps/web/.env.development`，填入自己的測試用 `NEXT_PUBLIC_LIFF_ID` 與 `NEXT_PUBLIC_LINE_ADD_FRIEND_URL`。已有環境檔時，手動合併設定，避免覆蓋既有值。

`API_PROXY_TARGET` 填 Server 的來源位址，例如 `http://localhost:9995`，不包含 `/api`；省略時也使用此預設值。修改環境變數後，重新啟動 Web。

### API 代理

分別啟動 Server 與 Web（根目錄 `npm run dev:server`、`npm run dev:web`）後，前端一律呼叫相對路徑 `/api/...`。例如從 `http://localhost:9994` 呼叫 `/api/templates?limit=10`，會轉送至 `http://localhost:9995/api/templates?limit=10`，保留 `/api` 前綴；不需要 `NEXT_PUBLIC_API_BASE_URL`。

只有 `NODE_ENV=development` 啟用此代理；`/health` 不在轉送範圍內。LINE 測試帳號與 HTTPS 通道的準備方式見專案環境設定。

## 測試環境

Test 使用 `.env.test.example` 的假 LIFF ID 與假的加入好友網址，不啟用開發代理。測試替身的實作另依測試流程處理，目前未建立。

## 正式環境

Production 由 Nginx 將 `/api/...` 分流至 Server，不使用 `API_PROXY_TARGET`。Nginx 部署設定由部署工作處理。

Next.js 將 `NEXT_PUBLIC_LIFF_ID` 與 `NEXT_PUBLIC_LINE_ADD_FRIEND_URL` 編入瀏覽器程式，必須在 `next build` 時提供正確值；更換後需重新建置。

## 關聯文件

- [專案環境設定]：環境用途、變數定義與 LINE 測試準備
- [系統架構]：請求路徑與部署架構
- [前端架構]：前端資料夾責任與引用方向
- [前端測試]：前端測試相關說明

[專案環境設定]: ../../../../docs/project/environments.md
[系統架構]: ../../../../docs/project/architecture.md
[前端架構]: ../architecture.md
[前端測試]: ../testing.md
