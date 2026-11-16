# accessRecords — 資料規則

> 定義登入紀錄與 API 超限聚合紀錄的業務資料規則。欄位型別、可空、預設值與資料庫約束以各表 schema 為準。
>
> **文件狀態：已核准。** 已依工程師授權同步全路由合併限流與各路由累計拒絕次數的紀錄決策；文件核准不代表程式或資料庫操作已完成。

## 適用範圍

適用於 accessRecords 擁有的 `login_records` 與 `api_request_records`。

不在本文件範圍：

- 執行期檔案 Log：見 [後端 Log 規範][logging-docs]。
- 舊資料清理排程與刪除方式：見 [dataCleanup]。

## 相關資料表

| 資料表 | 用途 | Schema |
| --- | --- | --- |
| `login_records` | 每次登入成功或失敗 | [`login_records` schema][login_records-schema] |
| `api_request_records` | 超過閾值的 API 請求聚合結果 | [`api_request_records` schema][api_request_records-schema] |

## 登入紀錄規則

- 登入成功與失敗都必須寫入 `login_records`。
- 無法對應使用者時，`user_id` 可以為空；`status` 仍必須填寫。
- `status = success` 時不填 `fail_reason`。
- `status = failed` 時必須填寫 `fail_reason`，格式為 `錯誤代碼：文字簡述`。錯誤代碼供程式判斷與統計；文字簡述不得洩漏敏感資訊。
- `logged_in_at` 是登入嘗試的業務時間，可以與列的 `create_time` 不同。
- `ip` 與 `user_agent` 僅供稽核，不作為帳號識別。

## API 超限聚合規則

### 計數範圍

- 所有進入後端的 API 請求，不論是否已認證，都必須納入計數；本階段不設排除項目。
- 成功、錯誤及超限後被拒絕的請求都計入；不得因回應失敗而扣回次數。同時到達的請求亦須各自計入，不得漏算。
- 若保留健康檢查 API，也必須納入計數；由其他服務提供、未進入後端 API 的靜態資源不屬於此計數範圍。

### 限流計數鍵與紀錄聚合鍵

限流採全路由合併計數，計數鍵不包含 `route`；不同路由、資源 ID 或查詢條件不會取得各自獨立的限流額度。

| 條件 | 限流計數鍵 | 說明 |
| --- | --- | --- |
| 有 `user_id` | `user_id` + `window_start` | 同一使用者所有路由共用額度，IP 不參與計數鍵 |
| 無 `user_id` | `ip` + `window_start` | 同一 IP 的所有路由共用額度 |

`api_request_records` 仍保留路由資訊，使用下列紀錄聚合鍵；它與上方限流計數鍵用途不同，不得用每路由次數作為全路由限流判斷。資料庫只存超限聚合結果，不為每一筆 API 請求建列。

| 條件 | 紀錄聚合鍵 | 說明 |
| --- | --- | --- |
| 有 `user_id` | `user_id` + 正規化 `route` + `window_start` | `ip` 必填但僅作參考，不參與聚合鍵 |
| 無 `user_id` | `ip` + 正規化 `route` + `window_start` | `user_id` 為空 |

其他約定：

- `window_start`：秒與毫秒歸零，採本地時區語意。
- `route`：必須存正規化 route（例如 `/api/reports/:id`），不得存含資源 ID 或 query 的原始 URL。
- `ip`：一律必填（與 [`api_request_records` schema][api_request_records-schema] 一致）。
- 若日後改為 `user_id` 與 IP 共同聚合，須另定規則；目前不適用。

### 超限處理與閾值

- 應用或中介層先累計同一限流計數鍵的全路由請求總次數，以該總次數判斷是否超限。
- 上限由 Server 環境變數 `RATE_LIMIT_MAX_REQUESTS` 設定，預設為每個分鐘窗 `20` 次，須為正整數；設定與生效方式以 [環境設定][environments-rate-limit] 為準，不另建資料表欄位。
- 全路由總次數未超過上限：不寫入 `api_request_records`，繼續原 API 流程；後續業務回應成功或錯誤均不撤銷計數。
- 全路由總次數超過上限：拒絕原 API 操作、回傳 HTTP `429`，並盡力新增或更新保留路由資訊的超限紀錄。回應不依賴此次落庫是否成功；不要求當前路由自身也超過上限才判定超限。
- 例如上限為 `20`，同一使用者在同窗先呼叫案件路由 `15` 次，再呼叫公司路由 `10` 次，合計 `25` 次，第 `21～25` 次回 `429`。這些數字表示全路由限流計數，不代表各列 `request_count` 應填入的數值。
- `request_count` 只記錄該路由因超限被拒絕的次數，依下方 [超限紀錄次數定義][request-count-rules] 寫入；不得以全路由總次數直接填入。
- 本表只保留超限分鐘窗的紀錄，不能作為全部 API 流量的統計來源。寫入失敗可能造成紀錄缺漏或次數未更新，處理方式見 [flows.md]。

### 超限紀錄次數定義

- `request_count` 表示同一紀錄聚合鍵、同一分鐘窗內，因超限被拒絕的該路由請求次數；不包含超限前放行的成功或錯誤請求，也不包含其他路由的請求。
- 該路由在該窗首次因超限被拒絕時，累計拒絕次數為 `1`；同鍵後續每個因超限被拒絕的新請求各計一次，並依該路由的累計拒絕次數更新既有紀錄。下一個分鐘窗另行累計。
- 例如全路由上限為 `20`，第 `21` 次請求為案件路由，該路由首次被拒絕的紀錄值為 `1`；其後案件路由再被拒絕 `2` 次、公司路由被拒絕 `2` 次，兩筆路由紀錄分別為 `3`、`2`（假設寫入均成功），不是全路由總次數 `25`。
- 超限前不需為本紀錄保留各路由的全部請求計數；全路由限流計數仍須包含所有請求。不得將本表值、各路由值的加總或紀錄是否存在，作為全路由限流總數。
- 紀錄寫入採盡力處理，失敗可能造成缺列或次數未更新；後續超限請求仍依正常流程嘗試新增或更新，但不保證先前缺漏會完整補回，不得將本表宣稱為完整的拒絕請求統計。失敗處理與不重試限制依 [flows.md]。

**後備鍵**（無法取得真實值時改用的固定字串，以便繼續計數與落庫）：

| 情況 | 後備鍵字面值 |
| --- | --- |
| 無法解析 IP | `unknown`（無論當次是否以 IP 為聚合鍵，都寫入 `ip`） |
| 無法取得正規化 route | `/unknown` |

後備 IP 用於限流計數與紀錄；後備 route 僅用於紀錄，不影響全路由計數鍵。後備值與真實值依各自用途使用相同的計數或紀錄唯一性規則，不另建標記或例外規則。

本模組只規範 HTTP 429 回應，不規範前端提示文案。步驟見 [flows.md]。

## 查詢規則

### 篩選條件

以下條件皆選填；同時提供多個條件時，紀錄必須全部符合。

| 條件 | 登入紀錄 | API 超限聚合紀錄 |
| --- | --- | --- |
| 時間區間 | 依 `logged_in_at` 篩選 | 依 `window_start` 篩選 |
| 使用者 | 精確比對 `user_id` | 精確比對 `user_id` |
| IP | 精確比對 `ip` | 精確比對 `ip` |
| 登入結果 | 依 `status` 篩選 `success` 或 `failed` | 不適用 |
| API 路由 | 不適用 | 精確比對正規化 `route` |

- 未提供時間區間時，預設查詢當下往前 7 天，以查詢當下為終點。
- 自訂時間區間時，起訖必須成對提供，且起點必須早於終點；不符合時拒絕查詢。
- 時間區間採含起點、不含終點；日期時間格式依 [共用規範][conventions]。
- 本階段不提供全文搜尋、任意排序或公司篩選。

### 排序與查詢結果

- 預設依上述業務時間由新到舊排列；時間相同時，再以紀錄唯一識別值固定順序。
- 查無符合條件的資料時，成功回傳空清單，不視為錯誤。
- 查詢一律分頁，參數與回應格式依 [共用規範][conventions]；`pageSize` 預設 10、最大 100，超過時以 100 計。
- 查詢角色、資料可見範圍與欄位揭露限制見 [permissions.md]。

## 唯一性

- `login_records`：無業務唯一鍵；依 `user_id`、`logged_in_at` 等索引查詢。
- `api_request_records`：同一紀錄聚合鍵只能一列，仍包含 `route`；不是每個限流計數鍵只能一列。同窗持續超限時，依 [超限紀錄次數定義][request-count-rules] 更新該路由的累計拒絕次數。

| 條件 | 紀錄業務唯一鍵 |
| --- | --- |
| 有 `user_id` | `(user_id, route, window_start)` |
| 無 `user_id` | `(ip, route, window_start)` |

**資料庫實體約束**（同表無法用兩個全域 UNIQUE 同時表達條件唯一，且雙 UNIQUE 會讓同 IP 不同使用者互斥）：

| 條件 | 資料庫作法 |
| --- | --- |
| 有 `user_id` | 對 `(user_id, route, window_start)` 建 UNIQUE |
| 無 `user_id` | 對 `(ip, route, window_start)` 只建索引；唯一性由應用層保證（例如 upsert／先查再寫）。不得另建會作用於已認證列的 `(ip, route, window_start)` 全域 UNIQUE |

欄位與索引細節見 [`api_request_records` schema][api_request_records-schema]。

## 生命週期

- 本模組沒有獨立狀態機。
- `login_records`：以新增為主，建立後不開放人工更正；`status` 是該次登入結果的快照。
- `api_request_records`：同一分鐘窗內可更新該路由的累計超限拒絕次數 `request_count`；不開放人工更正，窗結束後該列即為歷史紀錄。
- 保留期限見 [ADR-0002]（現行 180 天）；到期清理由 [dataCleanup] 執行，刪除方式以 dataCleanup 文件為準。
- 本模組不提供手動刪除；操作限制見 [permissions.md]。

## 關聯一致性

- 寫入時：`user_id` 有值，必須對應當時有效的 [`users.id`][users-schema]。
- 使用者硬刪除後，歷史紀錄仍須保留；兩表處理不同：

| 資料表 | 硬刪除後對 `user_id` 的處理 |
| --- | --- |
| `login_records` | 設為 `NULL`（可與 DB `ON DELETE SET NULL` 對齊） |
| `api_request_records` | 保留原字串，不得設為 `NULL`；允許已無對應 `users` 列。因此不建立指向 `users.id` 的外鍵，也不得使用會清空或阻擋刪除的 FK 行為（例如 `ON DELETE SET NULL`、`ON DELETE RESTRICT`） |

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：流程步驟。
- [permissions.md]：查詢與操作限制。
- [共用規範][conventions]：日期時間與分頁約定。
- [`api_request_records` schema][api_request_records-schema]：API 超限表結構。
- [`login_records` schema][login_records-schema]：登入紀錄表結構。
- [`users` schema][users-schema]：使用者主檔（`user_id` 對照）。
- [ADR-0002]：保留天數。
- [後端 Log 規範][logging-docs]：執行期檔案 Log。
- [dataCleanup]：到期清理。
- [環境設定][environments-rate-limit]：限流上限環境變數、預設值與生效方式。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[permissions.md]: ./permissions.md
[conventions]: ../../project/conventions.md
[api_request_records-schema]: ../../schemas/api_request_records.md
[login_records-schema]: ../../schemas/login_records.md
[users-schema]: ../../schemas/users.md
[ADR-0002]: ../../decisions/ADR-0002-audit-log-attachment-retention.md
[logging-docs]: ../../../apps/server/docs/logging.md
[dataCleanup]: ../dataCleanup/overview.md
[environments-rate-limit]: ../../project/environments.md#api-限流上限
[request-count-rules]: #超限紀錄次數定義
