# LINE 測試帳號設定手冊

> 記錄工程師自行建立測試用 LINE 官方帳號，並完成 Messaging API、LINE Login、LIFF、HTTPS 通道與圖文選單設定的步驟與設定值。
>
> **文件狀態：已核准。** 2026-11-04 依工程師決策新增 `NEXT_PUBLIC_LINE_ADD_FRIEND_URL` 的設定步驟，同日工程師重新核准。先前版本依 2026-10-15～10-27 實際設定與工程師確認結果整理；2026-10-27 圖文選單改為 Server 啟動時自動建立；2026-11-02 確定瀏覽器也使用 LIFF 登入，第一階段不使用 Callback URL；2026-11-02 工程師核准。

## 適用範圍

適用於 Development 環境。測試用官方帳號由每位工程師各自申請、不共用，原因見[環境設定]。

- 不適用正式官方帳號；正式網域設定見[部署規範]。
- 不含登入、綁定與 Webhook 的程式實作；登入流程見 [lineAuth]。
- Secret 與 Access Token 只寫入本機環境檔，不寫入本文件或任何提交至 Git 的檔案。

## 名詞說明

| 名詞                  | 說明                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Provider              | LINE Developers 後台的分組單位。同一 Provider 下的 Channel，同一個 LINE 使用者會得到相同的 userId        |
| Messaging API channel | 官方帳號的程式介面，用於推播與接收 Webhook 事件                                                          |
| LINE Login channel    | 讓使用者以 LINE 帳號登入網站的設定；LIFF App 建在這個 Channel 底下                                       |
| LIFF                  | 取得使用者身分的 LINE 前端框架，本系統在 LINE App 與瀏覽器都以它登入；LIFF URL 格式為 `https://liff.line.me/<LIFF ID>` |
| HTTPS 通道            | 把本機服務暫時公開成 HTTPS 網址的工具，本專案使用 ngrok                                                  |

## 設定前準備

- 個人 LINE 帳號：作為官方帳號擁有者，也是測試登入的帳號。
- ngrok 帳號與 CLI，並完成一次 `ngrok config add-authtoken <token>`。
- 本機前後端可以啟動，見[本機開發環境][local-development]。

## 設定步驟

### 1. 建立官方帳號

1. 開啟 <https://entry.line.biz/form/entry/unverified>，以個人 LINE 帳號登入並建立帳號。
2. 本次使用的帳號名稱：`怡良/怡振 官方客服`。

### 2. 啟用 Messaging API

Messaging API channel 必須從官方帳號啟用；2024-09-04 起無法在 Developers Console 直接建立。

1. 開啟 [LINE Official Account Manager][oa-manager]，選擇官方帳號，進入「設定 → Messaging API」，按「啟用 Messaging API」。
2. 第一次啟用會要求填寫開發者姓名與 Email。
3. Provider 選擇或建立 `yiliangBot`。

到 [LINE Developers Console][developers-console] 的 Messaging API channel 設定 Webhook：

| 欄位        | 設定值                             |
| ----------- | ---------------------------------- |
| Webhook URL | `https://<ngrok>/api/line/webhook` |
| Use webhook | 關閉（Webhook 程式完成前）         |

- Webhook 路徑 `/api/line/webhook` 已於 2026-10-27 經工程師確認。路徑必須以 `/api/` 開頭，才會被轉送至 Server。
- 目前沒有接收 Webhook 的程式；開啟 Use webhook 會讓 LINE 送出的事件失敗，Verify 也會失敗。
- Manager 的自動回應與加入好友歡迎訊息維持預設，未變更。

### 3. 建立 LINE Login channel

在 Developers Console 的 Provider `yiliangBot` 下建立 LINE Login channel。LINE Login 與 Messaging API 必須在同一個 Provider，同一位使用者的 userId 才會一致。

| 欄位         | 設定值                                                                               |
| ------------ | ------------------------------------------------------------------------------------ |
| Channel name | `怡良/怡振 官方客服`                                                                 |
| App types    | Web app                                                                              |
| Callback URL | `https://<ngrok>/api/line/login/callback`（暫時值）                                  |

- 第一階段瀏覽器也使用 LIFF 登入，`liff.login()` 登入後導回 LIFF Endpoint URL，不使用 Callback URL；目前沒有程式接收這個路徑。未來新增 LINE Login 授權碼流程時，再決定 Callback 的正式路徑。

Channel 為 Developing 狀態時，只有 Roles 中的 Admin 或 Tester 能登入。用來測試的 LINE 帳號必須先加入「Roles」。

### 4. 建立 LIFF App

在 LINE Login channel 的「LIFF」頁籤新增：

| 欄位              | 設定值              |
| ----------------- | ------------------- |
| LIFF app name     | `售服入口`          |
| Size              | Full                |
| Endpoint URL      | `https://<ngrok>/`  |
| Scopes            | `openid`、`profile` |
| Add friend option | On (normal)         |

- Endpoint 設為網站根目錄，依[前端路由]從 `/` 進入後再依登入與綁定狀態導頁。
- LIFF URL 後面可以接路徑，例如 `https://liff.line.me/<LIFF ID>/reports` 會開啟 `https://<ngrok>/reports`。
- `openid` 是取得 ID token 的必要 Scope，未勾選時 Server 無法驗證身分。
- 首頁目前尚未接入 LIFF 登入程式，正式登入功能完成前，開啟只會看到首頁畫面。

### 5. 啟動 HTTPS 通道

ngrok 指向 Web 的 dev Port（目前為 `9994`，以 `apps/web/package.json` 的 `dev` 指令為準）。`/api` 由 Next.js 轉送至 Server，只需要一條通道。

```powershell
ngrok http 9994
```

複製畫面上 `Forwarding` 的 `https://xxxx.ngrok-free.app`，作為本文件的 `<ngrok>`。

免費方案每次啟動網址都會變更，必須重新設定：

| 位置                           | 欄位           |
| ------------------------------ | -------------- |
| LIFF App                       | Endpoint URL   |
| Messaging API channel          | Webhook URL    |
| `apps/server/.env.development` | `APP_BASE_URL` |

圖文選單使用固定的 LIFF URL，不需要隨通道網址更新。LINE Login channel 的 Callback URL 第一階段不使用，不需要更新。

### 6. 確認圖文選單

圖文選單由 Server 啟動時以 Messaging API 自動建立，不在 Manager 建立。Manager 的選單是所有好友共用，無法依綁定狀態切換；以 API 建立的選單不會出現在 Manager，也無法在 Manager 編輯。建立、更換與切換規則見 [lineAuth 流程 — 圖文選單切換][lineAuth-richmenu]。

| 選單         | 版型                                   | 連結                                                                                           | 用途                                         |
| ------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 帳號綁定選單 | 一格：帳號綁定                         | `https://liff.line.me/<LIFF ID>/bind`                                                          | 預設選單，所有好友（客戶與內部人員）一開始看到 |
| 客戶選單     | 兩格：左「問題回報」、右「查看回報單」 | 左：`https://liff.line.me/<LIFF ID>/reports/new`；右：`https://liff.line.me/<LIFF ID>/reports` | 綁定客戶公司後由 Server 連結給該使用者       |
| 內部選單     | 一格：管理後台                         | `https://liff.line.me/<LIFF ID>/`（首頁依角色導向）                                            | 綁定內部公司後由 Server 連結給該使用者       |

`<LIFF ID>` 為 Server 環境變數 `LINE_LIFF_ID`。連結為 2026-10-27 的暫定值。圖片為 `apps/server/assets/rich-menu/unbound.png`、`customer.png` 與 `internal.png`，規格是 PNG、2500×843、1 MB 以內。

1. 確認已填好 `LINE_CHANNEL_ACCESS_TOKEN` 與 `LINE_LIFF_ID`（見第 7 步）。
2. 啟動 Server，Log 中應出現圖文選單已建立或已沿用的紀錄。
3. 手機 LINE 加入官方帳號為好友，退出聊天室再重新進入，應看到帳號綁定選單。
4. 若之前在 Manager 建過選單，將它關閉。API 設定的預設選單會蓋過 Manager 的選單，保留著容易混淆。

要更換選單時，替換 `apps/server/assets/rich-menu/` 的圖片或修改選單設定，再重新啟動 Server 即可。

### 7. 填寫環境變數

在 LINE Developers Console 取得下列值，填入本機環境檔。環境檔由 `.gitignore` 排除，變數定義見[環境設定]。

| 環境檔                         | 變數                        | 來源                                                                                        |
| ------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------- |
| `apps/server/.env.development` | `LINE_CHANNEL_SECRET`       | Messaging API channel →「Basic settings」→ Channel secret                                   |
| `apps/server/.env.development` | `LINE_CHANNEL_ACCESS_TOKEN` | Messaging API channel →「Messaging API」→ Channel access token (long-lived)，空白時按 Issue |
| `apps/server/.env.development` | `LINE_LOGIN_CHANNEL_ID`     | LINE Login channel →「Basic settings」→ Channel ID                                          |
| `apps/server/.env.development` | `LINE_LOGIN_CHANNEL_SECRET` | LINE Login channel →「Basic settings」→ Channel secret                                      |
| `apps/server/.env.development` | `APP_BASE_URL`              | 目前的 `https://<ngrok>`，不含結尾 `/`                                                      |
| `apps/server/.env.development` | `LINE_LIFF_ID`              | 與 Web 的 `NEXT_PUBLIC_LIFF_ID` 相同                                                        |
| `apps/web/.env.development`    | `NEXT_PUBLIC_LIFF_ID`       | LINE Login channel →「LIFF」→ LIFF ID                                                       |
| `apps/web/.env.development`    | `NEXT_PUBLIC_LINE_ADD_FRIEND_URL` | `https://line.me/R/ti/p/<Bot basic ID>`；Bot basic ID 在 Messaging API channel →「Messaging API」，以 `@` 開頭 |

- LIFF ID 格式為 `<Channel ID>-<英數字>`，前段必須等於 `LINE_LOGIN_CHANNEL_ID`；不一致時 Server 驗證 ID token 會失敗。
- 兩個 Channel 各有自己的 Channel secret，不可互換。
- `NEXT_PUBLIC_LIFF_ID` 與 `NEXT_PUBLIC_LINE_ADD_FRIEND_URL` 在 Web dev 啟動時讀入，修改後須重新啟動 Web。
- Server 缺少任一必填變數時會停止啟動並列出缺少的變數名稱。

## 驗證紀錄

2026-10-22 以暫時測試頁完成驗證，兩種情境皆通過：

| 情境          | 進入方式                                                  | 結果                                             |
| ------------- | --------------------------------------------------------- | ------------------------------------------------ |
| 電腦瀏覽器    | 開啟 LIFF URL，按登入後以 `liff.login()` 導向 LINE 登入頁 | 取得 ID token，Server 向 LINE 驗證成功           |
| 手機 LINE App | 點圖文選單開啟 LIFF URL                                   | 自動登入，取得 ID token，Server 向 LINE 驗證成功 |

當時 Endpoint URL 為 `https://<ngrok>/line-test`，使用暫時測試頁與測試 API。測試程式已移除，目前無法重複此驗證；正式驗證方式見[待確認事項][待確認-驗證]。

## 常見錯誤

| 症狀                                          | 常見原因與處理                                                                                                                                                       |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 開啟網址先看到 ngrok 警告頁                   | 免費方案的提示，按 Visit Site 繼續                                                                                                                                   |
| 頁面有出現但按鈕沒反應、LIFF 沒有初始化       | Next.js dev 預設只信任 `localhost`，透過通道網址載入的前端程式可能被擋下；檢查 `apps/web/next.config.ts` 是否有 `allowedDevOrigins`，見[待確認事項][待確認-dev-來源] |
| LIFF 初始化失敗：`invalid authorization code` | 登入後網址上的一次性授權碼被用了兩次。dev 模式 React Strict Mode 會執行 Effect 兩次，`liff.init()` 必須確保只執行一次；也不要重新整理還帶著 `?code=` 的網址          |
| LIFF 初始化失敗，訊息提到 URL 或 endpoint     | Endpoint URL 與目前的通道網址不一致                                                                                                                                  |
| 按登入後 LINE 頁面出現錯誤                    | 登入帳號不在 LINE Login channel 的 Roles 中                                                                                                                          |
| 取不到 ID token                               | Scope 未勾選 `openid`；修改後須登出再重新登入                                                                                                                        |
| Server 驗證失敗：`Invalid IdToken Audience`   | `LINE_LOGIN_CHANNEL_ID` 與 LIFF 所屬的 LINE Login channel 不一致                                                                                                     |
| Server 驗證失敗：`IdToken expired`            | ID token 已過期，重新整理頁面後再試                                                                                                                                  |
| 聊天室沒有圖文選單                            | Server 啟動時建立選單失敗（查看 Server Log），或尚未加入好友；退出聊天室後重新進入                                                                                   |
| 綁定後仍是帳號綁定選單                        | Server 啟動時未取得客戶選單或內部選單，或呼叫 LINE 失敗；查看 Server Log，重啟 Server 後再登入一次就會連結                                                                     |

## 例外與限制

本文件與下列文件內容尚未同步，本次不修改：

- [環境設定]與[系統架構]仍記載 Web `3000`／Server `3001`；目前 dev Port 為 Web `9994`／Server `9995`。
- [系統架構]與 Webhook 的 API Contract 尚未記錄 Webhook 路徑 `/api/line/webhook`。

圖文選單目前的限制：

- 更換客戶選單或內部選單時，要讀取資料庫重新連結使用者；Server 的資料庫連線程式（`src/infrastructure/database`）完成前，該步驟無法執行，舊的客戶選單與內部選單會保留。

## 待確認事項

### 正式登入驗證方式

**背景**

2026-10-22 以暫時測試頁驗證通過，測試程式已移除。

**待決定問題**

正式登入功能完成後，本文件應以哪個頁面或流程驗證設定是否正確。

**決策結果**

待確認；須於 [lineAuth] 核准並實作後更新本文件。

### Web dev 允許通道網址來源

**背景**

測試時曾在 `apps/web/next.config.ts` 加入 `allowedDevOrigins: ["*.ngrok-free.app"]`，目前已不在設定中；移除後透過通道開啟是否會被擋下，尚未驗證。

**待決定問題**

是否正式加入 `allowedDevOrigins`。

**決策結果**

待確認；修改程式須指定 `角色：developer`。

## 關聯文件

- [環境設定]：環境變數、Secret 管理與 LINE 測試帳號要求。
- [本機開發環境][local-development]：本機 MySQL／Redis 與 Port 配置。
- [前端路由]：LIFF 進入後的登入與導頁規則。
- [lineAuth]：LIFF 登入與綁定流程。
- [系統架構]：請求路徑分流與 LINE 整合範圍。
- [部署規範]：正式環境的 LINE 後台網址設定。

[環境設定]: ../project/environments.md
[部署規範]: ../project/deployment.md
[系統架構]: ../project/architecture.md
[lineAuth]: ../modules/lineAuth/overview.md
[前端路由]: ../../apps/web/docs/routing.md
[local-development]: ./local-development.md
[oa-manager]: https://manager.line.biz/
[developers-console]: https://developers.line.biz/console/
[待確認-驗證]: #正式登入驗證方式
[待確認-dev-來源]: #web-dev-允許通道網址來源
[lineAuth-richmenu]: ../modules/lineAuth/flows.md#圖文選單切換
