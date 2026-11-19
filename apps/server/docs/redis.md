# Server Redis 共用 Client 規範

> 定義 Server 共用 Redis Client 的連線、指令失敗與關閉方式，供共用連線層與後續模組使用。
>
> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

## 適用範圍

適用於 `apps/server` 的 Redis 共用連線層，以及使用 Redis 的快取、限流與報表查詢。Redis 用途與登入邊界依 [系統架構]：登入態不使用 Redis Session，業務資料與最新權限仍依 MySQL 與模組規則判斷。

本文件不實作登入、限流 Middleware、模組快取、排程或佇列，也不變更正式環境部署配置。

## 用途與常用做法

每個 Server 程序共用一個 Redis Client，程式放在 `src/infrastructure/redis/`。一般模組透過 `executeRedisCommand()` 存取 Redis，由連線層統一管理等待期限與錯誤；模組不得自行建立、連線或關閉 Client。檔案分工與可複製的使用範例見 [Redis 目錄 README][redis-readme]。

| 入口 | 責任 |
| --- | --- |
| `getRedisClient()` | 延遲建立並取得同一程序共用的 Client；取得物件不會自動連線，不保證已就緒 |
| `connectRedis()` | 由程序啟動入口呼叫，完成連線與啟動驗證 |
| `disconnectRedis()` | 由程序關閉入口呼叫，停止重連並釋放資源 |
| `executeRedisCommand(operation)` | 檢查是否完成連線驗證、限制等待期限與待處理額度，呼叫單次 Redis 操作並統一錯誤 |

上述四個函式目前已存在於 [Client 實作][redis-client]。並行啟動或關閉呼叫共用同一次進行中的流程，避免重複建立或釋放資源。不同 Server 程序各自擁有 Client，目前不建立連線池。callback 收到的 Client 可能是附帶 AbortSignal 的代理物件，仍使用同一組底層連線，不代表新增 Client。

一般指令共用連線；阻塞指令、Pub/Sub 與 `WATCH` 交易若有需求，須另行規劃專用連線，不直接加入一般模組的共用連線。

## 實作現況與驗證範圍

以下分開列出程式實況與既有驗證結果；本次文件工作只唯讀核對來源與文件，不重跑服務驗證、lint／typecheck／build，也不連線 Redis／MySQL。

| 項目 | 現況與依據 |
| --- | --- |
| 共用 Client 與指令入口 | 已實作於 [client.ts][redis-client]，包括待處理額度、指令等待、共用啟動／關閉與重連排程 |
| 安全錯誤 | 已實作於 [errors.ts][redis-errors]；回報固定代碼與訊息，不保存底層錯誤為 `cause` |
| 連線設定解析 | [config/redis.ts][redis-config] 已檢查 URL、DB 編號與憑證編碼，不在程式中提供連線 URL 預設值 |
| 啟動與關閉接線 | [Server 入口][server-entry] 已先檢查設定，依序驗證 MySQL、Redis，再監聽 HTTP；HTTP 收尾後嘗試釋放兩者，關閉總期限維持 10 秒 |
| 靜態與建置檢查 | 前次 Developer 工作已通過 Server lint、typecheck 與 build；本輪沒有重新執行 |
| Redis 連線與共用驗證 | 前次本機驗證 20 次 PING 全部回 PONG，確認 Client、並行啟動與關閉共用；來源模組與編譯產物均有 PING 驗證紀錄 |
| 逾時與故障路徑 | 前次使用臨時 TCP 代理／接收端驗證指令約 2 秒逾時、斷線後重連、啟動約 5 秒失敗且不自動重試、啟動中關閉，以及關閉約 2 秒後強制清理；未操作業務 Key |
| 本機環境值 | 前次連線驗證僅於驗證程序提供本機 URL，之後獨立設定步驟已將該本機的 `REDIS_URL` 補入環境檔並核對；設定後未重跑完整 Server 啟動，不代表隊友環境也已配置 |
| 尚未驗收 | 完整 Server／HTTP 與 MySQL、Redis 啟停整合、隊友全新安裝，以及 Test／Production 實際連線、TLS／ACL 與容量行為未據此驗收 |
| 尚未實作 | 限流 Middleware、業務快取、`request_count` 落庫，以及 `RATE_LIMIT_MAX_REQUESTS` 的載入／使用端；不能因 Client 完成而視為已完成 |

目前設定解析器限定 Development DB `0`、Test DB `1`，Production 依 URL 的非負整數 DB 編號；不接受 URL 查詢參數或 fragment。這是本次核對到的實作限制，來源見 [設定解析][redis-config]；支援 `rediss://` 的程式路徑不代表 TLS 已經實測。

## 長期原則

- Redis 資料可能過期、遺失或被清空，不得作為唯一業務資料來源；模組必須能依用途處理不可用情況。
- Redis 連線恢復與失敗指令重送分開處理。不得因自動重連就自行重送結果不明的寫入指令。
- 逾時代表未能及時確認結果，不保證 Redis 未執行，也不代表遠端操作已取消或回滾。
- 共用連線層回報錯誤，不一律吞掉錯誤或偽裝成快取未命中；使用端依下方用途規則處理。
- 連線字串、密碼、Token 與敏感資料內容不得出現在診斷訊息。

## 專案設定與約定

### 套件、連線與環境隔離

沿用既有 `redis` 套件。本次核對 manifest 宣告為 `^6.3.0`，lockfile 與本機安裝為 `6.3.0`；Redis 服務維持版本 8。此紀錄不要求安裝、升級或修改套件版本宣告。

連線僅從 `REDIS_URL` 取得，依 [環境設定] 的既有載入流程讀取；除了必填檢查，連線層須檢查 URL 協定、主機、連接埠與非負整數 DB 編號。支援 `redis://` 與 `rediss://`，後者使用 TLS；不得在程式中硬編碼憑證。

| 環境 | 連線目標與 DB 約定 |
| --- | --- |
| Development | Windows 本機連線目標 `127.0.0.1:9996`，DB `0`；URL 未指定 DB 時視為 `0` |
| Test | 使用與 Development 不同的 DB `1`；實際連線主機與映射 Port 由 Test 的 `REDIS_URL` 指定 |
| Production | 依正式環境 `REDIS_URL`；Compose 內服務目標與配置見 [環境設定]，不套用 Development 的本機 Port |

Test 與 Development 不得使用相同 DB 編號，依 [測試規範] 執行隔離。實作本文件不代表三份實際環境檔已填妥，也不授權修改環境範例。

Development 的選用 Redis 可保留既有 AOF 與資料 volume；這是選用配置，不把 Redis 當成資料真實來源。任何環境的模組都不得依賴 Redis 資料永遠存在。

### 啟動與連線驗證

Redis 為選用擴充，未啟用時不要求 REDIS_URL、不呼叫 connectRedis、不阻擋 HTTP；預設 Compose 不啟動 Redis，server 不依賴其 healthcheck。保留 Client／範例供新專案明確接入，不新增沒有使用端的快取／限流。

明確啟用才驗證 URL、註冊 error 事件、連線並 PING；沿用單次 3 秒、總驗證 5 秒與失敗清理，不無限重試。啟用方定義功能就緒接點，不把選用服務重新變成所有 Server 的啟動條件。

### 執行期間重連與指令等待

| 項目 | 約定 |
| --- | --- |
| 網路暫時異常 | 自動重連，基礎等待間隔由 `500ms` 指數增加，最高 `5,000ms`，每次另加 `0～250ms` 隨機延遲 |
| 重連次數 | 網路暫時異常持續重連；明確的設定、認證或權限錯誤停止重試並回報 |
| 離線指令佇列 | 設定 `disableOfflineQueue: true`，未就緒或重連期間立即拒絕新指令，不等待恢復後補送 |
| 指令等待期限 | 共用指令執行函式將單次呼叫端等待限制為 `2` 秒 |
| 待處理指令上限 | 初期 `1,000` 筆，達上限立即拒絕，不無限累積 |
| 失敗指令重送 | 共用連線層不自動重送失敗或結果不明的寫入指令 |

重連設定只處理執行期間中斷，不得使啟動驗證改為無期限重試。關閉開始後不得再啟動重連；恢復就緒後接受新的操作，不補送已拒絕的離線操作。

目前實作將套件的 `socket.reconnectStrategy` 設為 `false`，由共用層的計時器統一執行上述重連政策，避免兩套機制重複重試。就緒驗證與重連中的新操作由 `executeRedisCommand()` 拒絕；直接呼叫底層 Client 的指令會繞過共用函式提供的完整等待與狀態檢查，一般模組不得以此方式取代共用入口。

#### 等待期限與執行結果

本次唯讀核對的 `redis 6.3.0` 實作會在指令從待送佇列送出時移除該筆佇列的 timeout／abort 監聽。因此，只設定套件的指令 `timeout` 或 AbortSignal，不足以宣稱已限制送出後等待回應的全程時間。

共用指令執行函式必須另外限制呼叫端等待期限，並處理底層 Promise 後續完成或拒絕，避免未處理的拒絕。呼叫端逾時與底層指令取消是不同保證；不可把等待截止寫成已取消 Redis 操作。底層仍在等待的指令也不得因呼叫端已逾時就被視為已完成而無限制放入新指令。

例如 `INCR` 已在 Redis 執行，但回應未送達，呼叫端仍可能逾時；自動重送會造成重複計數。共用層應回報結果不明，由模組依用途處理，不以重試掩蓋。

### 指令失敗處理

保留 RedisError、安全診斷、等待期限及結果不明處理，不自動重送寫入。fallback、快取及限流政策由新專案另訂；本範本沒有業務使用端，不沿用舊售服限流門檻或 HTTP 映射要求。

### 程序關閉與資源釋放

沿用 [資料庫規範] 的 Server 關閉總期限 `10` 秒，包含 HTTP 收尾與所有資源釋放，不能為 Redis 另外延長整體期限。

1. 停止接收新 HTTP 請求，讓既有請求在總期限內完成；收尾期間仍保留其需要的連線。
2. 既有請求收尾後，停止 Redis 重連與新指令，呼叫 `close()` 正常關閉，並釋放 MySQL 資源。
3. Redis 正常關閉最多等待 `2` 秒，且不得超過整體剩餘時間；超時使用 `destroy()` 強制銷毀連線。若尚未就緒而無法正常收尾，亦須停止連線嘗試並釋放資源。
4. 任一資源釋放失敗，仍嘗試釋放其他資源；不得因 Redis 失敗跳過 MySQL 清理。
5. 整體期限到達或資源釋放失敗時以非零狀態結束，不得宣稱正常關閉完成。

重複的關閉呼叫共用同一個關閉流程，不重新計時或建立新 Client。

### Key、TTL 與資料格式

TTL（Time To Live）是 Key 的有效期限。所有應用 Key 必須有到期時間，不建立永久快取。

| 項目 | 約定 |
| --- | --- |
| Key 格式 | `<project>:<環境>:<用途>:v1:<識別片段>`；環境使用 `development`、`test`、`production` |
| 用途 | 依用途區分，例如 `cache`、`rate-limit` |
| 資料範圍 | 識別片段包含必要的公司、使用者與查詢條件，避免跨公司或跨權限誤用同一份快取 |
| 敏感資訊 | 不放 Token、密碼、問題全文；必要識別片段採一致編碼或雜湊 |
| 快取期限 | 於各模組開發時依需求決定是否快取、TTL 與失效方式，不預先替業務模組加入快取，也不設定適用所有資料的預設秒數 |
| 建立與到期 | 儘可能以同一個原子操作完成寫入與設定期限，避免留下沒有期限的資料 |
| 結構化資料 | 使用 JSON，讀取後驗證內容，不能只靠 TypeScript 型別斷言 |
| 日期 | JSON 日期使用含時區的 ISO 字串，格式依 [共用規範]，不套用 MySQL 的台北本地時間儲存轉換 |
| 清理 | 刪除明確 Key；批次維護使用 `SCAN`，應用程式不得使用 `KEYS *`、`FLUSHDB` 或 `FLUSHALL` |

例如 `<project>:development:cache:v1:...` 用於說明已確認的命名骨架；各模組識別片段、快取內容、查詢參數正規化與失效條件仍須另行確認。共用 Client 不代替模組決定資料可見範圍。

本輪移除舊限流及稽核業務規則。未來限流與快取政策由新專案另行設計，不由共用 Client 決定。


## 關聯文件

- [系統架構]：Redis 用途、登入邊界與正式部署資料保存政策。
- [環境設定]：環境變數、Development Port 與 Production 連線目標。
- [資料庫規範]：MySQL 啟動驗證與 Server 關閉總期限。
- [共用規範]：API 回應、錯誤代碼與日期格式。
- [測試規範]：Test Redis 與 Development 的 DB 隔離要求。
- [開發用 Docker Compose]：僅供核對現有 Redis 服務配置，不代表容器目前已啟動。
- [Redis 目錄 README][redis-readme]：檔案分工、共用 Client 使用範例與錯誤處理。

[系統架構]: ../../../docs/project/architecture.md
[環境設定]: ../../../docs/project/environments.md
[資料庫規範]: ./database.md
[共用規範]: ../../../docs/project/conventions.md
[測試規範]: ../../../docs/project/testing.md
[開發用 Docker Compose]: ../../../docker-compose.dev.yml
[rate-limit-environment]: ../../../docs/project/environments.md
[redis-readme]: ../src/infrastructure/redis/README.md
[redis-client]: ../src/infrastructure/redis/client.ts
[redis-errors]: ../src/infrastructure/redis/errors.ts
[redis-config]: ../src/config/redis.ts
[server-entry]: ../src/index.ts
