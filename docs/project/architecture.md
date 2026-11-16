# LINE 售服系統架構

> 說明 LINE 售服系統的組成、請求路徑、技術選用、部署架構與維運方式，作為模組設計與部署文件的依據。
>
> **文件狀態：已核准。** 2026-11-13 依工程師決策於「逾時未接單排程」明定嘗試狀態以 `project_reports.overdue_status` 持久化，同日工程師核准。

## 適用範圍

適用於 LINE 售服系統的整體架構。資料表結構、API 規格與各模組細節由模組文件與 API Contract 定義；部署步驟與環境變數見[部署規範]與[環境設定]。

## 系統組成

| 元件                    | 責任                                                                       |
| ----------------------- | -------------------------------------------------------------------------- |
| LINE 官方帳號           | 圖文選單入口、Webhook 事件、推播通知卡片                                   |
| Web（`apps/web`）       | Next.js RWD 網頁：綁定、回報、案件處理、管理與統計介面                     |
| Server（`apps/server`） | Express API：權限判斷、案件流程、附件存取、LINE 推播、逾時排程             |
| MySQL                   | 帳號、客戶公司、售服專案、案件與附件路徑                                   |
| Redis                   | API 頻率限制、快取、報表撈取（登入態不使用 Redis Session；見「身分驗證」） |
| Nginx                   | 反向代理與 HTTPS                                                           |

LINE 負責入口與通知，主要操作都在 Web 完成。

## 請求路徑

1. 使用者從 LINE 圖文選單或瀏覽器開啟網站。
2. 請求經防火牆（只開放 80 與 443）到達 Nginx；80 只用於 Let's Encrypt 憑證驗證與轉址至 HTTPS。
3. Nginx 依路徑分流：
   - `/api/...` → Server（3001）
   - 其他路徑 → Web（3000）
4. Server 存取 MySQL、Redis 與附件目錄，並呼叫 LINE Messaging API 推播通知。

使用一組新購網域，Web 與 API 共用同一網域，只需一張 HTTPS 憑證，不需處理跨網域。

## 身分驗證

- 系統以 LINE 作為唯一登入方式，第一階段一律使用 **LIFF**：
  - 從 LINE App 開啟（圖文選單）時，自動取得使用者身分。
  - 從電腦瀏覽器開啟時，以 `liff.login()` 導向 LINE 登入頁取得使用者身分。
  - 兩種開啟方式登入的是同一個帳號。
  - LINE Login 授權碼流程第一階段不使用，未來需要時再新增。
- Server 確認 LINE 身分且使用者符合可登條件後，由 [lineAuth](../modules/lineAuth/overview.md) 簽發雙 Token（皆為 JWT）：
  - **access**：效期 5 分鐘，交給前端置於**記憶體**（如 Redux），請求以 `Authorization: Bearer` 攜帶。
  - **refresh**：效期 3 天（自登入成功起算，使用中不延長），置於 **httpOnly cookie**；資料表 `refresh_tokens` 存 hash 底帳。每次登入成功新建一筆，不撤銷其他裝置的 refresh，允許多台裝置同時登入。
- 受保護 API：middleware 驗證 access；過期或無效回 **401**。前端呼叫換票 API（帶 refresh cookie）取得新 access 後重試原請求。換票只發 access，不延長 refresh。
- middleware 在 access 通過後須查 DB 最新使用者狀態與角色（及公司可登規則）；不得只依賴 JWT 內過期前的角色快取。
- 系統管理員停用帳號或變更角色時：撤銷該使用者所有有效 refresh；後續請求依 DB 狀態立即拒絕或改以新角色授權，且無法再換票。
- 使用者登出時：撤銷 refresh cookie 對應的那一筆並清除 cookie，之後須重新登入。
- **不**使用 Redis 存放登入 Session。
- 登入、綁定、登出與 Token 流程見 [lineAuth](../modules/lineAuth/overview.md)。

## LINE 整合

- 通知一律使用 Messaging API 的 Push API 主動推播卡片。
- Webhook 只處理：
  - 驗證 LINE 簽章，驗證失敗的請求必須拒絕。
  - 「加入好友」等帳號事件。
- 系統不接收、不記錄聊天內容。客戶與真人客服的一對一對話使用 LINE Official Account Manager，不經過本系統。
- 主動推播計入官方帳號每月訊息額度。

## 逾時未接單排程

- Server 使用 `node-cron` 每分鐘執行一次檢查。
- 找出仍為待接單、距建立時間已滿 15 分鐘（經過時間 ≥ 15 分鐘），且尚未嘗試逾時通知（`project_reports.overdue_status = false`）的案件，向該專案的接單人（`project_members.type = dispatcher`）發起通知；不含處理／備用人員與專案負責人。詳細業務規則見 [errorReports 流程](../modules/errorReports/flows.md)。
- 正常運作時，在取得通知資格後的下一次每分鐘排程檢查時觸發；不要求恰好在第 15 分鐘送達。未滿 15 分鐘或已接單的案件不得觸發。
- 同一案件的逾時通知只嘗試一次；成功、失敗、部分收件人成功或結果不明時，均不重試、不補送，接受部分人可能收不到。
- 記錄通知嘗試及結果；推播服務確認接受請求不代表使用者已閱讀。明確失敗保留失敗紀錄，連線逾時或中斷而無法確認結果時記為「結果不明」，不得記成成功。
- 嘗試狀態持久化於 `project_reports.overdue_status`（逾期狀態，預設 `false`）：排程對案件發送逾時通知後改為 `true`，之後不再發送。本欄只表示已發送，不代表送達；推播結果仍依上一點記錄（欄位定義見 [`project_reports` schema](../schemas/project_reports.md)）。
- 後續排程或重啟後不得將已嘗試但失敗、結果不明的案件當成未嘗試而再次發送；寫入 `overdue_status` 與發送的時序及防止重複執行須由實作配合。本節只規範逾時未接單通知，不擴大至其他通知類型。

## 附件

- 使用 `multer` 接收上傳，存放於 `apps/server/public`，依模組分資料夾；資料庫只記錄檔案路徑。
- 禁止以 `express.static` 或其他方式公開附件目錄。附件只能透過 API 下載，下載前必須依[專案概覽]的可見範圍檢查權限。
- 附件目錄必須加入 `.gitignore`，不得提交至 Git。
- 案件完成後 90 天自動刪除附件。
- 附件不備份。主機硬碟故障時，處理中案件的附件可能遺失。
- 上傳檔案類型與大小限制由模組文件定義。

## 技術選用

| 範圍   | 技術                               | 用途                                                                  |
| ------ | ---------------------------------- | --------------------------------------------------------------------- |
| Web    | Next.js、React、TypeScript         | 前端頁面                                                              |
| Web    | Tailwind CSS                       | 樣式                                                                  |
| Web    | Redux Toolkit                      | 狀態管理                                                              |
| Web    | redux-persist                      | 將 Redux 資料保存至 localStorage                                      |
| Web    | axios                              | 呼叫 API                                                              |
| Web    | zod                                | 表單與資料驗證                                                        |
| Web    | dayjs                              | 日期轉換                                                              |
| Web    | react-icons                        | 頁面圖示                                                              |
| Web    | framer-motion                      | 頁面轉換動畫（有需求時使用）                                          |
| Web    | @line/liff                         | 在 LINE App 內取得使用者身分（LINE 官方 LIFF SDK，LIFF 自動登入必需） |
| Web    | next-intl                          | 依語言讀取語系檔文字                                                  |
| Server | Express、TypeScript                | API                                                                   |
| Server | zod                                | 請求 params、query、body 的 schema 驗證與型別推導                     |
| Server | Prisma                             | MySQL 存取                                                            |
| Server | jsonwebtoken、cookie-parser        | 登入憑證                                                              |
| Server | redis                              | 頻率限制、快取                                                        |
| Server | multer                             | 附件上傳                                                              |
| Server | node-cron                          | 逾時排程                                                              |
| Server | exceljs                            | 匯出統計報表                                                          |
| Server | winston、winston-daily-rotate-file | Log                                                                   |
| Server | dotenv                             | 載入環境檔                                                            |
| 測試   | Vitest                             | 單元測試與整合測試                                                    |
| 測試   | Supertest                          | API 整合測試                                                          |

新增上表以外的套件時，應先記錄用途與選用原因。

Server 選用 `zod`，讓前後端採用相同的驗證工具，並以 schema 描述輸入規則及推導解析後的型別；兩端仍各自驗證，不直接引用另一個 App 的內部程式。後端共用驗證函式的使用與失敗回應約定見[後端請求資料驗證]。本項為已確認的技術選用，套件安裝與共用函式仍待 Developer 實作。

## 部署架構

- 地端部署，沿用公司既有機房主機，主機與內網隔離（DMZ 或獨立 VM）。
- 正式主機為 Windows，以 Docker Desktop 執行；Web、Server、MySQL、Redis、Nginx 等服務全部以 Docker Compose 管理，完整清單見[部署規範][部署規範-部署單位]。
- 以下資料必須在容器重建後仍保留：
  - MySQL 資料、Let's Encrypt 憑證：Docker 具名 volume（由 Docker 保管，不放在 Windows 資料夾）
  - 附件：綁定正式主機 `C:\ocs-data\uploads`
  - Log：綁定正式主機 `C:\ocs-data\logs`
- Redis 不保存為持久資料；容器重建後不保留。
- HTTPS 憑證使用 Let's Encrypt。換證時網站保持服務；驗證檔由 Nginx 與 Certbot 共用目錄提供。映像標籤、Compose 服務名稱與設定檔路徑見[部署規範][部署規範-部署單位]。

### 自動啟動與重啟

| 情況     | 處理方式                                                                                                                                                               |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 主機開機 | Windows 開機後自動登入部署帳號，Docker Desktop 隨登入啟動；容器設 `restart: unless-stopped`，隨 Docker 啟動                                                            |
| 程式結束 | 依 restart 設定自動重啟                                                                                                                                                |
| 程式卡住 | Web 與 Server 必須提供 `GET /health`。Docker 每 30 秒探測該路徑，連續 3 次無回應判定異常，由 autoheal 只重啟該 Web 或 Server 容器；不監看 MySQL、Redis、Nginx、Certbot |

部署與回滾的維護期間，須保持外部寫入與背景排程停止，避免自動重啟使寫入提前恢復；確認結果後再依[部署規範]恢復服務。

## 備份與 Log

- MySQL 每日自動備份，保留 30 天。
- 附件不備份。
- Log 使用 winston 寫入每日輪替檔案。
- 發生異常或自動重啟時不主動通知，系統管理員事後從 log 查看。

## 第一階段資安

- 全站 HTTPS。
- 驗證 LINE Webhook 簽章。
- 依角色控制功能與資料可見範圍。
- API 頻率限制（Redis）。
- 上傳檔案類型與大小限制。
- 防火牆只開放 80 與 443；80 只用於憑證驗證與轉址至 HTTPS。

資安強化屬於第二階段。

## 未來可擴充

下列項目目前不做，未來有需求時再加入：

| 項目                       | 可選方式                                            |
| -------------------------- | --------------------------------------------------- |
| 異常或重啟時通知系統管理員 | LINE 推播（計入訊息額度）或 Email（需準備寄信信箱） |

## 目前限制

以下項目須由 `角色：developer` 處理：

- Server 已安裝 `bcrypt`、`cors`、`p-queue`，但用途未定義，須確認用途並補入[技術選用]，或移除。
  - `bcrypt`：系統只使用 LINE 登入，沒有密碼需要加密。
  - `cors`：Web 與 API 共用同一網域，不需跨網域；目前設定允許任何網域呼叫 API。
  - `p-queue`：可能用於控制推播速度，但尚無文件說明。

## 關聯文件

- [專案概覽][專案概覽-來源]
- [部署規範]
- [環境設定]
- [開發指南]
- [測試規範]
- [ADR-0001：採用 Prisma 與 MySQL]
- monorepo 系統架構：原引用目標 `docs/architecture.md` 不存在，來源尚缺，待補充。

[部署規範]: ./deployment.md
[環境設定]: ./environments.md
[專案概覽]: ./overview.md#權限與可見範圍
[部署規範-部署單位]: ./deployment.md#部署單位
[技術選用]: #技術選用
[後端請求資料驗證]: ./conventions.md#後端請求資料驗證
[專案概覽-來源]: ./overview.md
[開發指南]: ./development.md
[測試規範]: ./testing.md
[ADR-0001：採用 Prisma 與 MySQL]: ../decisions/ADR-0001-prisma-mysql.md
