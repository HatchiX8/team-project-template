# accessRecords — 流程

> 說明登入紀錄、API 超限聚合紀錄與稽核查詢的處理步驟。
>
> **文件狀態：已核准。** 已依工程師授權同步全路由合併限流與各路由累計拒絕次數的紀錄流程；文件核准不代表流程已實作或通過驗證。

## 適用範圍

適用於 accessRecords 的資料庫紀錄產生與查詢。模組邊界見 [overview.md]；寫入條件與生命週期見 [data-rules.md]。

## 登入紀錄流程

1. 使用者發起登入。
2. 系統判斷成功或失敗，並組裝欄位：
   - 必填：`status`、`logged_in_at`。
   - `status = failed` 時：必須填寫合規的 `fail_reason`。
   - 其餘依可取得情況填入：`user_id`、`ip`、`user_agent`。
3. 系統同步寫入 `login_records`。
4. 若另寫執行期檔案 Log，必須遵守 [後端 Log 規範][logging-docs]。

欄位與寫入條件見 [data-rules.md]。

## API 超限聚合流程

1. API 請求進入中介層。
2. 中介層依 [data-rules.md] 決定限流計數鍵：已登入為使用者＋分鐘窗，未登入為 IP＋分鐘窗，並累計全部路由的次數（含後備 IP）。成功、錯誤、同時到達及超限後被拒絕的請求均須計入，`route` 不參與此計數鍵。
3. 全路由總次數未超過環境設定的上限：不寫入 `api_request_records`，繼續原 API 流程；後續錯誤不扣回計數。
4. 全路由總次數超過上限：拒絕原 API 操作，回傳 HTTP `429`。依本次正規化路由與紀錄聚合鍵累計該窗的拒絕次數，該路由首次被拒絕為 `1`，後續同鍵被拒絕的新請求各計一次；盡力依該路由累計拒絕次數新增或更新 `request_count`。紀錄聚合鍵仍包含 `route`，不得以該路由自身未超過上限而放行；回應不依賴此次落庫是否成功。

計數範圍、上限變數及後備鍵以 [data-rules.md] 為準；`request_count` 的語意與範例見 [超限紀錄次數定義][request-count-rules]。放行的成功或錯誤請求不計入各路由的拒絕次數，但仍計入全路由限流總數；不得以全路由總數覆寫各路由紀錄。本模組不規範前端提示文案。

## 查詢流程

1. 確認查詢者為系統管理員（僅系統管理員可查）。
2. 依 [查詢規則][query-rules] 檢查篩選條件與時間區間；未提供時間時套用最近 7 天，自訂起訖不成對或起點不早於終點時拒絕查詢。
3. 查詢登入紀錄或 API 超限聚合紀錄，多個條件必須全部符合，並依查詢規則排序及分頁。
4. 回傳該類紀錄的完整欄位（含其 `ip`、`user_agent`，不遮罩）；查無資料時成功回傳空清單。

角色與資料範圍見 [permissions.md]；分頁回應格式見 [共用規範][conventions]。

## 寫入失敗處理

### 登入紀錄

同步寫入 `login_records` 失敗時：

1. 不阻斷登入主流程（成功或失敗回應照常回傳）。
2. 不重試稽核紀錄寫入。
3. 寫入執行期 `error` Log，供後續追查。

### API 超限聚合紀錄

同步寫入或更新 `api_request_records` 失敗時：

1. 不改變中介層已依計數決定的 HTTP 回應：仍回傳 429，不放行原 API 操作。
2. 不重試本次稽核紀錄寫入；同窗後續的新超限請求仍依正常流程嘗試新增或更新，值依 [超限紀錄次數定義][request-count-rules] 使用該路由的累計拒絕次數，不得以全路由最新總數代替。先前寫入失敗可能留下缺列或次數缺漏，不保證後續操作完整補回。
3. 寫入執行期 `error` Log，供後續追查。

執行期 Log 的欄位與禁止內容依 [後端 Log 規範][logging-docs] 處理。

## 關聯文件

- [overview.md]：模組概覽。
- [data-rules.md]：資料規則。
- [permissions.md]：查詢權限。
- [後端 Log 規範][logging-docs]：執行期檔案 Log。
- [共用規範][conventions]：分頁等共用約定。

[overview.md]: ./overview.md
[data-rules.md]: ./data-rules.md
[query-rules]: ./data-rules.md#查詢規則
[permissions.md]: ./permissions.md
[logging-docs]: ../../../apps/server/docs/logging.md
[conventions]: ../../project/conventions.md
[request-count-rules]: ./data-rules.md#超限紀錄次數定義
