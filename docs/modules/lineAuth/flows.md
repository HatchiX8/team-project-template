# lineAuth — 流程

> 說明 LIFF 登入、綁定、access／refresh JWT、middleware 授權、換票、登出與 refresh 撤銷交接。
>
> **文件狀態：已核准。**

## 適用範圍

適用於 lineAuth 的登入、綁定前查詢公司、綁定（含依公司類型寫入或重設角色）、Token 簽發／換票、登出、授權 middleware，以及圖文選單的建立、更換與依綁定狀態切換。

不適用：

- 公司主檔維護、清空 `company_id`、帳號停用／再啟用／維運指派角色本體，以及停用／維運改角色／解除公司綁定時對 `refresh_tokens` 的撤銷寫入（見 [orgMaintenance]）
- `binding_key` 產生與查看，以及第二階段核發、輪替、撤銷與伴隨的清 `company_id`、refresh 撤銷寫入（見 [bindingCredentials 流程][bindingCredentials-flows]）
- `login_records` 欄位與 `fail_reason` 代碼本體（見 [accessRecords]）
- Messaging API Webhook／推播
- 清空 `company_id`、停用人員與第二階段 Key 輪替／撤銷時取消圖文選單連結（見 [orgMaintenance]、[bindingCredentials 流程][bindingCredentials-flows]）
- 以 Redis 存放登入 Session
- 各業務功能流程

## Token 約定

| Token   | 格式 | 存放                                                                  | 效期                       | 用途                                     |
| ------- | ---- | --------------------------------------------------------------------- | -------------------------- | ---------------------------------------- |
| access  | JWT  | 前端記憶體（如 Redux，不 persist 到 localStorage）                    | 5 分鐘                     | 業務 API 授權（`Authorization: Bearer`） |
| refresh | JWT  | httpOnly cookie；DB [`refresh_tokens`][refresh-tokens-schema] 存 hash | 3 天（自每次登入成功起算） | 僅用於換發新 access                      |

- 每次登入成功（含綁定／重新綁定成功當下）：新建一筆 refresh（`expires_at`＝當下＋3 天）並設定 cookie；不撤銷同一使用者其他有效 refresh。
- 允許多台裝置同時登入：同一使用者可同時持有多筆有效 refresh，每台裝置各自一筆，不限制筆數，各自到期。重新綁定時一律撤銷全部，見「正常流程（重新綁定）」。
- refresh 效期固定自登入成功起算，使用中不延長；到期後須重新登入（裝置上仍有 LINE 身分時，登入頁會自動登入）。
- 換票 API：驗證 refresh 後只簽發新 access；不更新 `expires_at`、不旋轉 refresh。
- access JWT 須能識別使用者主體（如 `user_id`）並包含角色，也包含當次從資料庫取得的公司顯示名稱與原始姓名。Token 內容只供 Server 使用，前端不解析，名稱一律讀取 API 回應的 `user`；詳細規則見 [名稱資料與前端顯示][name-display-rules]。可不含 `company_id`／`status`；授權仍以 DB 為準。
- 本系統不使用 Redis Session。

## 受保護 API 授權接入

受保護 API 的 access 簽章、效期、類型與最新 DB 狀態檢查，以及拒絕對應，集中見 [受保護 API 權限][protected-api-permissions]。業務授權以最新資料庫狀態為準。登入與 refresh API 已有實作，本次待辦為公共 access 驗證及最新 DB 授權接入，不代表須重做登入 API，也不表示已驗證既有程式。

公共能力依 [後端架構][server-architecture] 放置；業務模組不得直接 import lineAuth 的內部 service、repository 或 token。

## 取得 LINE 身分（LIFF）

第一階段從 LINE App 與瀏覽器開啟都使用 LIFF，取得的 LINE 使用者識別對應 [`users.line_user_id`][users-schema]（見 [系統架構 — 身分驗證][architecture-auth]）。

1. 使用者開啟 LIFF 頁：
   - 從 LINE App（例如圖文選單）開啟時，LIFF SDK 自動完成 LINE 端登入。
   - 從電腦／一般瀏覽器開啟時，前端以 `liff.login()` 導向 LINE 登入頁，使用者登入後導回原頁面。
2. 前端以 LIFF SDK 取得 ID token。
3. 前端將 ID token 交給對應的 Server API。登入只送 ID token；綁定前查詢公司時一併送 `binding_key`；綁定時同一請求一併送 `binding_key`，首次綁定另送 `name`。
4. Server 驗證 ID token 有效，並解析出 LINE 使用者識別；於同一請求接續登入或綁定判斷。失敗見「LINE 身分相關失敗」。

### 入口約定

- App 內與瀏覽器都以 LIFF 登入；不另設密碼登入。
- LINE Login 授權碼流程第一階段不使用，未來需要時再新增入口。
- 未完成公司綁定或未滿足登入條件前，不得簽發有效業務 access／refresh。

### LINE 身分相關失敗

| 情況                                                                                  | 處理                                                                          |
| ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 請求缺憑證、欄位空白或格式明顯無效                                                    | 拒絕登入／綁定；不寫 `login_records`                                          |
| 已提交憑證，但 ID token 驗證失敗，或 LINE 端錯誤／逾時以致無法得到有效 `line_user_id` | 拒絕登入／綁定；寫 failed `login_records`（`fail_reason` 見 [accessRecords]） |

## 正常流程（登入）

登入判斷順序（取得有效 `line_user_id` 之後）：

1. `users.status = 'disabled'` → 拒絕發票；寫 failed `login_records`。（即使 `company_id` 為 `NULL` 也不走引導綁定。）
2. 尚無對應列 → 不發票；回業務結果「需要首次綁定」；不寫 `login_records`。
3. 已有列且 `company_id` 為 `NULL`（且非 `disabled`，即 `active`）→ 不發票；回「需要重新綁定」；不寫 `login_records`。
4. 所屬公司不存在或非 `'active'` → 拒絕發票；寫 failed `login_records`。
5. `status = 'active'`、`company_id` 非空、公司可登、LINE 身分一致 → 進入發票。

簽發 Token：取得目前所屬公司顯示名稱與使用者原始姓名 → 新建 [`refresh_tokens`][refresh-tokens-schema]（hash、`expires_at`＝＋3 天；不撤銷該使用者其他有效 refresh）→ Set-Cookie refresh JWT → 回應 body 給前端 access JWT（5 分鐘，含兩項名稱資料）置記憶體，並以 `user` 回傳兩項名稱資料供前端顯示。名稱取值適用所有 access 簽發路徑，包含下方首次／重新綁定與換票；不新增查詢或簽發資格。

成功時觸發成功 `login_records`。寫入失敗不阻斷發票與回應，不回滾已寫入的 Token（見 [accessRecords]）。

## 綁定前查詢公司

使用者在綁定頁輸入 `binding_key` 後，前端先呼叫查詢 API，把對應的公司顯示給使用者確認，再送出綁定。查詢只讀取資料：不建立或更新 `users`、不發票、不切換圖文選單、不寫 `login_records`（含 LINE 身分驗證失敗）。

1. 請求攜帶 LINE 身分憑證（LIFF ID token）＋ `binding_key`；不送 `name`。
2. Server 驗證 ID token 並解析 `line_user_id`。
3. 依「查詢失敗種類」的順序檢查；全部通過時回傳下表五項：

| 項目         | 說明                                                           |
| ------------ | -------------------------------------------------------------- |
| 公司 ID      | `companies.id`                                                 |
| 公司名稱     | `companies.name`                                               |
| 公司顯示名稱 | `companies.display_name`                                       |
| 身分         | 內部公司回「內部」，其餘回「客戶」；判斷方式見「公司解析約定」 |
| 綁定金鑰     | `companies.binding_key`                                        |

- 不回傳角色或其餘公司欄位；前端可按需要使用公司顯示名稱，不在本流程固定其顯示位置。
- 是否需要填姓名，由前端依登入結果（需要首次綁定／需要重新綁定）判斷；查詢不回傳。
- 查詢通過不代表綁定一定成功；送出綁定時，依「正常流程（首次綁定）」或「正常流程（重新綁定）」重新檢查全部條件（查詢與送出之間公司可能已被停用）。
- 第一階段不限制查詢次數。

### 查詢失敗種類

單次請求只回一種錯誤；依下列順序檢查，先符合者先回：

1. LINE 身分：請求無效或驗證失敗（皆不寫 `login_records`）
2. 帳號已停用：`users.status = 'disabled'`
3. 帳號已經綁定：`active` 且 `company_id` 非空（應走登入）
4. 金鑰錯誤：`binding_key` 空白，或明文等值查無公司
5. 公司不能綁定：已對到公司，但其 `status` 非 `active`

查詢不檢查預設角色是否存在；缺少時於送出綁定時依「綁定失敗種類」拒絕。

## 正常流程（首次綁定）

1. 請求攜帶 LINE 身分憑證（LIFF ID token）＋ `binding_key` ＋ `name`。
2. 前提：尚無對應 `users` 列。同一對綁定 API 由 Server 依 DB 狀態分支，客戶端不另選「首次／重新」路徑。已有列且 `company_id` 為 `NULL` 時走重新綁定，不得當首次綁定成功；已可登入見「綁定失敗種類」。
3. 驗證（失敗見「綁定失敗種類」；不寫 `login_records`），建議優先序見該節：
   1. 名稱：trim 後非空且長度 ≤ 100（對齊 [`users` schema][users-schema]）。
   2. 公司可綁：以 `binding_key` 明文等值找到公司、公司 `active`、憑證非空。
   3. 依公司類型的預設角色存在：內部公司為 `roles.id = 'handler'`，客戶公司為 `roles.id = 'user'`。
4. 新建 `users`：`id` 與 `create_id` 同一 UUID；寫入 `line_user_id`、`name`、`company_id`、`status = 'active'`，以及依公司類型的 `role_id`：
   - 綁到內部公司：`role_id = 'handler'`。
   - 綁到客戶公司：`role_id = 'user'`。
   - `name` 僅為使用者輸入的原始姓名，不加公司前綴；內部人員沿用相同規則。發票時另取綁定公司的顯示名稱，見 [名稱資料與前端顯示][name-display-rules]。
5. 同一操作內建使用者與發票同成同敗（全成或全回滾／等價不宣告成功）。成功 `login_records` 必須觸發；寫入失敗不阻斷主流程、不回滾已成功的綁定與發票（見 [accessRecords]）。

## 正常流程（重新綁定）

第一階段（第一版）會進入重新綁定的情況，只有系統管理員在 [orgMaintenance] 把 `company_id` 清成 `NULL`、要求本人重新綁定（見「重新綁定的觸發」）。

1. 請求攜帶 LINE 身分憑證＋ `binding_key`（不必 `name`）；與首次綁定為同一對入口 API，由 Server 依 DB 狀態分支。
2. 前提：已有 `users`、`status = 'active'`、`company_id` 為 `NULL`。若已可登入（已綁定），見「綁定失敗種類」。
3. 驗證公司／憑證（不改 `name`）。失敗見「綁定失敗種類」；不寫 `login_records`。
4. 依綁定公司的類型重設角色：
   - 綁到客戶公司：改成 `user`。
   - 綁到內部公司：原本是 `user` 的改成 `handler`；原本是 `handler`、`manager`、`analyst`、`admin` 的保留。
   - 不檢查目標角色是否存在於 [`roles`][roles-schema]；不以「預設角色不存在」拒絕。
5. 更新 `company_id`（可換公司）與重設後的 `role_id`，確保 `status = 'active'`。
6. 不論角色是否有變，一律在同一操作內撤銷該使用者所有有效 refresh；`users` 更新與撤銷 refresh 全部成功或全部回滾。解除公司綁定時通常已撤銷全部 refresh，此步驟為保險，確保重新綁定前留下的有效 refresh 不會沿用。
7. 同一操作內 `users` 更新與發票同成同敗。成功 `login_records` 必須觸發；寫入失敗不阻斷主流程、不回滾已成功的更新與發票（見 [accessRecords]）。

### 公司解析約定

- 客戶與內部人員皆以 `binding_key` 解析所屬公司，共用同一套機制。
- 內部公司由種子資料預建、全系統只有一間。辨識方式為以固定公司 UUID 比對 `companies.id`，不新增公司類型或標記欄位（見 [內部公司辨識][companies-internal]）。`companies.id` 等於該 UUID 者為內部公司，其餘為客戶公司。
- `companies.code` 不得作為綁定憑證。
- 不另設「內部代碼」綁定路徑。
- 比對為明文等值，區分大小寫。`companies.binding_key` 欄位定序為 `utf8mb4_bin`（見 [`companies` schema][companies-schema]），資料庫查詢已區分大小寫，但比對時會忽略尾端空白，所以查到公司後，Server 必須再以 `===` 比對輸入值與 `companies.binding_key`；不相同時視為查無公司。
- 儲存與生命週期見 [bindingCredentials]。

## 受保護 API 與 middleware

1. 前端以 `Authorization: Bearer <accessJWT>` 呼叫業務 API。
2. middleware（本模組定義之授權檢驗）：
   1. 驗證 access JWT 簽章與效期；失敗或過期 → 回應 401（前端可換票後重試；不進入業務邏輯）。
   2. 自 JWT 取得使用者主體（如 `user_id`），查 DB 最新 `users`（及所屬公司）：須 `status = 'active'`、`company_id` 非空、公司 `active`；並以當下 `role_id` 供後續權限判斷。
   3. 查無帳號時回 401 `UNAUTHORIZED`，進入下方既有換票流程。查到帳號但已停用、未綁公司或所屬公司不可用時，回對應的 403，前端不得自動換票。錯誤碼與前端處理見 [登入 API：受保護 API 的帳號狀態拒絕][protected-rejection]。
3. 通過後執行業務 handler。

## 短期 Token 過期與換票（前端 401 重試）

1. 業務請求收到 401 `UNAUTHORIZED`，例如 access 過期、無效或 access 有效但查無帳號。
2. 前端呼叫「重新產短期 token」API（自動帶 refresh httpOnly cookie；`credentials: 'include'`）。
3. Server：
   1. 讀 cookie；驗證 refresh JWT 簽章與效期；
   2. 計算 hash，查 [`refresh_tokens`][refresh-tokens-schema] 有效列（`revoked_at` 為 `NULL` 且未過期）；
   3. 對應使用者必須存在，且須滿足與登入發票相同的可登條件（`active`、`company_id` 非空、公司 `active`）；
   4. 從資料庫取得當前公司顯示名稱與原始姓名，只簽發含這兩項資料的新 access JWT（5 分鐘）回傳，並以 `user` 回傳兩項名稱資料；不沿用舊 token 的名稱，不更新 refresh。
4. 換票時若查無對應使用者、使用者不可登入，或 refresh cookie 無效，回 401 `REFRESH_TOKEN_INVALID`。前端收到此錯誤後結束登入狀態並導向登入流程。新 refresh 僅在登入成功時發放。
5. 換票成功：前端將新 access 寫回記憶體，重試原本失敗的業務請求。

換票因連線失敗、500 或 429 等原因無法完成時，不視為登入失效：使用途中保留登入狀態並顯示錯誤，使用者可再操作一次；頁面重新整理時記憶體沒有 access，仍導向登入流程。

換票失敗／成功皆不寫 `login_records`；重新 LINE 登入成功／失敗仍依「登入紀錄觸發」。

## 登出

使用者在頁首頭像選單按「登出」時，前端呼叫登出 API。介面見[登出 API][logout-contract]，登出後的畫面處理見[前端路由：登出][web-routing-logout]。

1. 前端呼叫登出 API，瀏覽器自動帶 refresh cookie；不需要 access，所以 access 過期也能登出。
2. Server 有收到 cookie 時，計算 hash 並查 [`refresh_tokens`][refresh-tokens-schema] 對應的列；該列有效（`revoked_at` 為 `NULL` 且未過期）時，寫入 `revoked_at`、`update_id`（該列的 `user_id`）與 `update_time`。
3. Server 清除 cookie 並回傳成功。

- 只撤銷 cookie 對應的那一筆，不撤銷同一使用者的其他列。允許多台裝置同時登入，所以在一台裝置登出，不會影響使用者在其他裝置的登入。
- 未帶 cookie，或查無對應列、該列已過期或已撤銷時，視為已登出，同樣清除 cookie 並回傳成功。
- 資料庫錯誤時回傳失敗且不清除 cookie，使用者仍維持登入，可以再試一次。
- 不檢查使用者與公司狀態，不寫 `login_records`，也不連結或取消圖文選單，因為登出不改變綁定狀態。
- 已簽發的 access 不會被撤銷。前端不再使用後，若已被複製出去，到期前（最長 5 分鐘）仍可通過驗證；middleware 仍依「受保護 API 與 middleware」查資料庫。
- 登出後再次進入系統時，依「取得 LINE 身分」重新登入。從 LINE App 開啟時會自動登入。

## 遺失裝置的處理

不提供「登出所有裝置」功能。本系統以裝置上的 LINE 身分登入，不使用密碼；撤銷 refresh 無法清除其他裝置上的 LINE 身分，那台裝置導向登入頁後會再自動登入，所以撤銷 refresh 擋不住仍登入 LINE 的裝置。

使用者遺失裝置時：

1. 使用者聯絡系統管理員。
2. 系統管理員在 [orgMaintenance] 停用該帳號。停用時撤銷該使用者所有有效 refresh，middleware 也會查資料庫拒絕，不論裝置上是否仍有 LINE 身分，下一個請求起都無法使用（見「停用、角色變更與解除公司綁定時撤銷 refresh」）。
3. 使用者自行處理 LINE 帳號（例如依 LINE 的方式登出遺失裝置），本系統不介入。
4. 處理完成後，使用者請系統管理員重新啟用帳號，再重新登入。重新啟用不恢復舊 refresh；遺失的裝置若仍登入 LINE，啟用後也能再登入，所以須先完成步驟 3。

## 重新綁定的觸發與憑證變更

產品規則來源：[ADR-0003]、[bindingCredentials]、[orgMaintenance]。

### 重新綁定的觸發（第一階段）

1. 系統管理員在 [orgMaintenance] 把使用者的 `company_id` 清成 `NULL`，要求本人重新綁定。[orgMaintenance] 只能清空 `company_id`，不能直接改成其他公司。
2. 依 DEC-014，[orgMaintenance] 在同一交易內清空 `company_id` 並撤銷該使用者所有有效 refresh（`revoked_at` 為 NULL 且 `expires_at` 大於當下）；全部成功或全部回滾，任一步失敗不得宣告解除成功。舊 refresh 不能換票；既有 access 不因 refresh 撤銷而改寫，下一請求仍由 middleware 查 DB 拒絕（未綁定），且與 access 無效的 401 區分，不得觸發換票死迴圈。
3. 使用者登入時回「需要重新綁定」，依「正常流程（重新綁定）」以目前有效的 `binding_key` 寫回 `company_id`、依公司類型重設角色並發票。

### 憑證不變（第一階段）

第一階段 `binding_key` 於建立公司時自動產生，之後不輪替也不撤銷（見 [bindingCredentials]），因此不影響已綁定的帳號；已綁定使用者照常登入與換票。

### 憑證輪替與撤銷（第二階段）

以下延到第二階段，第一版不實作：

- 輪替之後：新綁定只接受目前欄位上的新值；舊值不得再用於綁定比對。
- 撤銷之後：重新核發前，使用者若嘗試綁定，因查無有效憑證，依「憑證不正確／找不到公司」拒絕（綁定 API 不單獨區分「已撤銷未核發」與打錯 key；管理語意見 [bindingCredentials]）。

1. 輪替或撤銷時，由 [bindingCredentials] 將受影響使用者的 `users.company_id` 設為 `NULL`，並在同一業務操作內撤銷該等使用者所有有效 refresh（於 [bindingCredentials] 的 repository 跨表更新 `refresh_tokens`；不呼叫本模組程式碼）。清綁定與撤銷 refresh 須同成同敗。本模組不執行上述寫入。
2. 受影響名單以 [bindingCredentials] 清 `company_id` 時使用的同一批使用者為準。
3. 之後 middleware 與換票行為同「重新綁定的觸發」步驟 2；使用者依「重新綁定」以目前有效的 `binding_key` 寫回 `company_id` 並發票。

## 停用、角色變更與解除公司綁定時撤銷 refresh

1. [orgMaintenance] 將使用者停用（`active`→`disabled`），變更其 `role_id`，或解除公司綁定。
2. 人員寫入與撤銷該使用者所有有效 refresh（`revoked_at` 為 NULL 且 `expires_at` 大於當下）須同成同敗；撤銷寫入由 [orgMaintenance] 的 repository 跨表更新 `refresh_tokens`，不呼叫本模組程式碼。
3. 之後：無法換票；既有 access 若尚未過期，下一請求仍由 middleware 查 DB 拒絕（停用）或以新角色授權（改角色），不得只信 JWT 內舊快取。再啟用或改 `name` 不撤銷 refresh；解除公司綁定則依 DEC-014 撤銷，未綁定者也由 middleware 拒絕；[orgMaintenance] 只能清空 `company_id`，不能改成其他公司（見 [orgMaintenance]）。

重新綁定時一律撤銷 refresh，由本模組在重新綁定操作內執行，見「正常流程（重新綁定）」。

## 圖文選單切換

官方帳號有三個圖文選單：

| 選單         | 版型                                   | 對象                                         | 連結                                                                                                   |
| ------------ | -------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 帳號綁定選單 | 一格：帳號綁定                         | 所有好友的預設選單（未綁定的客戶與內部人員） | `https://liff.line.me/<LINE_LIFF_ID>/bind`                                                             |
| 客戶選單     | 兩格：左「問題回報」、右「查看回報單」 | 已綁定客戶公司的使用者                       | 左 `https://liff.line.me/<LINE_LIFF_ID>/reports/new`；右 `https://liff.line.me/<LINE_LIFF_ID>/reports` |
| 內部選單     | 一格：管理後台                         | 已綁定內部公司的使用者                       | `https://liff.line.me/<LINE_LIFF_ID>/`（首頁依角色導向，見[前端路由]）                                 |

LINE 會記住每位使用者連結的選單，使用者開啟聊天室時不會詢問 Server，所以綁定狀態改變時，必須由 Server 通知 LINE。

| 時機                                                   | 處理                                     |
| ------------------------------------------------------ | ---------------------------------------- |
| 首次綁定、重新綁定成功                                 | 依綁定公司的類型，連結客戶選單或內部選單 |
| 登入進入發票（登入判斷步驟 5）                         | 依目前所屬公司的類型，再連結一次         |
| 登入結果為已停用（步驟 1）或「需要重新綁定」（步驟 3） | 取消個別連結，恢復帳號綁定選單           |

- 公司類型的判斷方式與綁定時相同（見「公司解析約定」）。改角色不會改變公司類型，選單不變。
- LINE API 以 `users.line_user_id` 指定使用者。Messaging API 與 LIFF 所屬的 LINE Login channel 屬於同一個 Provider，兩邊的 userId 相同。
- 客戶選單與內部選單的 ID 由 Server 啟動時取得（見「圖文選單的建立與更換」）。尚未取得時，連結一律跳過並記錄 Log；取消連結不需要 ID，非 Test 環境照常執行。帳號綁定選單不需要 ID，取消個別連結後，LINE 會自動顯示預設選單。
- 在綁定或登入的資料庫寫入完成後，才呼叫 LINE API，且不納入同一交易。呼叫失敗時記錄 Log，綁定、登入的結果與回應不受影響，資料庫也不回滾。
- 重複連結同一個選單，或取消沒有連結的使用者，都不會產生額外影響，所以每次登入都可以執行。
- 尚無 `users` 列（步驟 2）時不處理，因為這種使用者本來就沒有個別連結。
- 所屬公司非 `active`（步驟 4）時不取消連結。[orgMaintenance] 停用公司時也不取消。使用者仍保留原客戶或內部選單，點選後由頁面與 API 拒絕。內部公司不能停用，此情況只發生於客戶公司。
- 圖文選單只是入口，不作為授權依據；頁面與 API 仍由 middleware 查資料庫判斷。
- Test 環境不建立、不更換、不連結、不取消圖文選單，也不呼叫 LINE。

### 圖文選單的建立與更換

Server 啟動時自動確認 LINE 上的選單，工程師不需要手動建立。

1. 依選單設定（版型、連結）與圖片檔內容計算識別碼。選單名稱為 `unbound-<識別碼>`（帳號綁定選單）、`customer-<識別碼>`（客戶選單）與 `internal-<識別碼>`（內部選單）。
2. 向 LINE 查詢現有選單。名稱相符的選單直接沿用；找不到時，建立新選單並上傳圖片。
3. 把帳號綁定選單設為預設選單。
4. 若有舊的客戶選單或內部選單，就把可登入的使用者（`active`、`company_id` 非空、公司 `active`）依所屬公司的類型，以批次 API 連結到對應的新選單（每次最多 500 人），全部成功後再刪除該類舊選單。任何一批失敗時，保留舊選單並記錄 Log，下次啟動時重新處理。
5. 刪除舊的帳號綁定選單。

- 「舊選單」是指名稱以 `unbound-`、`customer-` 或 `internal-` 開頭、但識別碼不符的選單；其他名稱的選單不處理。
- 各選單的連結見上方選單表；LIFF ID 取自 Server 環境變數 `LINE_LIFF_ID`（見[環境設定]）。
- 圖片為 `apps/server/assets/rich-menu/unbound.png`、`customer.png` 與 `internal.png`，規格是 PNG、2500×843、1 MB 以內。更換圖片或修改選單設定後重新啟動 Server，識別碼會改變，就會自動更換。
- 不阻擋啟動：Server 開始接受請求後，才在背景執行。LINE 無法連線、Token 錯誤或圖片檔不存在時，記錄 Log，Server 照常運作；本次執行期間的連結依上一節跳過，下次重啟時再試。
- Test 環境整段圖文選單流程都不執行，也不呼叫 LINE（含建立、更換、連結與取消）。

## 登入紀錄觸發（與 [accessRecords] 交接）

| 情境                                                       | 是否寫 `login_records`                                |
| ---------------------------------------------------------- | ----------------------------------------------------- |
| 業務登入成功（含綁定／重新綁定成功當下發票）               | 必須（`success`）；寫入失敗不阻斷主流程               |
| 已提交 LINE 憑證但 ID token 驗證失敗，或 LINE 端錯誤／逾時 | 必須（`failed`）；`fail_reason` 由 [accessRecords] 定 |
| `disabled`、公司非 `active` 等拒絕登入                     | 必須（`failed`）                                      |
| 請求缺憑證／格式無效（尚未形成 LINE 驗證）                 | 不寫                                                  |
| 僅引導至首次／重新綁定                                     | 不寫                                                  |
| 綁定驗證失敗（不含 LINE 身分驗證失敗）                     | 不寫                                                  |
| 綁定前查詢公司（成功、失敗，含 LINE 身分驗證失敗）         | 不寫                                                  |
| access 401 或換票（refresh 換發 access）失敗／成功         | 不寫（換票非登入）                                    |
| 登出（成功、失敗）                                         | 不寫（登出非登入）                                    |

## 綁定失敗種類

單次請求只回一種業務錯誤；建議檢查優先序如下（先符合者先回）：

1. LINE 身分：請求無效（不寫稽核）或驗證失敗（見「LINE 身分相關失敗」）
2. 使用者已停用（`disabled`）
3. 綁定路徑不符：已可登入（`active` 且 `company_id` 非空）卻呼叫綁定 API → 應走登入
4. 名稱無效（僅首次）：trim 後為空或長度超過 100
5. 憑證不正確／找不到公司：`binding_key` 錯誤、空白，或明文等值查無公司（第二階段含公司憑證已撤銷以致查無；不要求 API 區分「打錯」與「已撤銷未核發」）
6. 公司不可綁：已對到唯一公司但其 `status` 非 `active`
7. 預設角色不存在（僅首次綁定：內部公司缺 `handler`、客戶公司缺 `user`；重新綁定不檢查）

| 種類                   | 說明                                                         |
| ---------------------- | ------------------------------------------------------------ |
| LINE 身分請求無效      | 缺欄位／格式錯；不寫 `login_records`                         |
| LINE 身分驗證失敗      | 有憑證但無法得到有效識別；寫 failed `login_records`          |
| 使用者已停用           | `users.status = 'disabled'`                                  |
| 路徑不符（應走登入）   | 已可登入卻呼叫綁定 API                                       |
| 名稱無效（僅首次綁定） | trim 後非空且 ≤ 100 以外                                     |
| 憑證不正確／找不到公司 | 含查無有效 `binding_key` 對應                                |
| 公司不可綁             | 公司 `status` 非 `active`                                    |
| 預設角色不存在         | 僅首次綁定；依公司類型為 `handler` 或 `user`；重新綁定不檢查 |

綁定失敗皆不寫 `login_records`（LINE 身分驗證失敗除外，見上表與「登入紀錄觸發」）。

## 例外流程（摘要）

| 情境                                                 | 預期處理                                                                                                          |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| LINE 身分請求無效                                    | 拒絕；不寫 `login_records`                                                                                        |
| LINE 身分驗證失敗                                    | 拒絕登入／綁定；寫 failed `login_records`                                                                         |
| access 過期或無效                                    | middleware 401；前端換票後重試                                                                                    |
| refresh 無效或使用者不可登而換票                     | 換票失敗；導向重新登入                                                                                            |
| 登出時 refresh 無效或未帶 cookie                     | 視為已登出；清除 cookie 並回傳成功                                                                                |
| 登出時資料庫錯誤                                     | 回傳失敗；不清除 cookie，使用者維持登入                                                                           |
| access 有效但查無帳號（middleware）                  | 回 401 `UNAUTHORIZED`，依既有流程換票。查無換票帳號時回 `REFRESH_TOKEN_INVALID`，前端結束登入狀態並導向登入流程。 |
| 帳號已停用、未綁公司或公司不可用（middleware）       | 回對應的 403，前端不得自動換票。                                                                                  |
| 尚無對應帳號或 `company_id` 為 `NULL`（非 disabled） | 不發票；區分引導首次／重新綁定；不寫 `login_records`                                                              |
| 綁定失敗                                             | 拒絕綁定；不寫 `login_records`（身分驗證失敗除外）                                                                |
| 綁定前查詢公司失敗                                   | 拒絕；不寫 `login_records`；種類見「查詢失敗種類」                                                                |
| 登入因公司非 `active` 被拒                           | 寫 failed `login_records`；不取消圖文選單                                                                         |
| 連結或取消圖文選單時 LINE API 失敗                   | 記錄 Log；不影響登入或綁定結果，不回滾                                                                            |
| Server 啟動時無法建立或確認圖文選單                  | 記錄 Log；照常啟動，本次執行跳過連結，下次重啟再試                                                                |
| Test 環境的圖文選單流程                              | 不建立、不更換、不連結、不取消，也不呼叫 LINE                                                                     |

## 狀態變化

- 無獨立狀態機。結果為：已登入（持有未過期 access，或可換票的有效 refresh）、完成綁定並登入、引導首次／重新綁定、或拒絕。
- refresh 有效性以 DB 列表達：未撤銷且未過期，且換票時 JWT 簽章／效期有效。
- 停用、改角色或重新綁定後 refresh 必須被撤銷；維護清空 `company_id` 亦須撤銷 refresh，與清空公司全部成功或全部回滾；業務授權以 DB 即時狀態為準。
- 登出只撤銷 cookie 對應的 refresh，不改變 `users` 的狀態或綁定。

## 跨模組互動

| 模組                 | 互動內容                                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [accessRecords]      | 登入成功／失敗寫入 `login_records`                                                                                                                                                                            |
| [bindingCredentials] | 驗證 `binding_key`；第一階段 Key 建立後不變；第二階段輪替／撤銷時清 `company_id` 並由其撤銷 refresh（同成同敗；不呼叫本模組）；第二階段清 `company_id` 後，由其批次取消圖文選單連結                           |
| [orgMaintenance]     | 清空 `company_id` 觸發重新綁定；停用／改角色／解除公司綁定時由其撤銷 refresh（同成同敗；不呼叫本模組）；middleware 查 DB 使權限立即生效；清空 `company_id` 或停用人員後，由其取消圖文選單連結；停用公司不取消 |

後端模組目錄之間不得互相 import；跨表寫入由負責業務操作的模組在自身 repository 執行（見 [後端架構][server-architecture]）。

## 關聯文件

- [overview.md]：模組目的與邊界。
- [data-rules.md]：資料規則。
- [名稱資料與前端顯示][name-display-rules]：內外部人員的名稱來源、組合方式及更新時機。
- [permissions.md]：權限與拒絕情境。
- [bindingCredentials]：憑證生命週期。
- [bindingCredentials 流程][bindingCredentials-flows]：Key 自動產生、查看與第二階段操作。
- [ADR-0003]：第二階段 180 天刷新與已綁定帳號影響。
- [orgMaintenance]：維運、清空 `company_id` 與撤銷 refresh 寫入。
- [accessRecords]：登入稽核。
- [系統架構 — 身分驗證][architecture-auth]：雙 Token 總覽。
- [後端架構][server-architecture]：模組依賴方向。
- [環境設定]：`LINE_LIFF_ID`。
- [前端路由]：內部選單連到首頁後的角色導向。
- [前端路由：登出][web-routing-logout]：登出後的畫面處理。
- [登出 API][logout-contract]：登出的介面。
- [LINE 測試帳號設定手冊][line-setup]：確認圖文選單已建立。
- [`users` schema][users-schema]：使用者。
- [`refresh_tokens` schema][refresh-tokens-schema]：refresh 底帳。
- [`roles` schema][roles-schema]：角色。
- [`companies` schema][companies-schema]：公司。
- [`apps/server/docs/database.md`][database-docs]：基礎四欄。

[overview.md]: ./overview.md
[data-rules.md]: ./data-rules.md
[name-display-rules]: ./data-rules.md#名稱資料與前端顯示
[permissions.md]: ./permissions.md
[bindingCredentials]: ../bindingCredentials/overview.md
[bindingCredentials-flows]: ../bindingCredentials/flows.md
[ADR-0003]: ../../decisions/ADR-0003-binding-key-refresh-180-days.md
[orgMaintenance]: ../orgMaintenance/overview.md
[accessRecords]: ../accessRecords/overview.md
[architecture-auth]: ../../project/architecture.md#身分驗證
[server-architecture]: ../../../apps/server/docs/architecture.md
[users-schema]: ../../schemas/users.md
[refresh-tokens-schema]: ../../schemas/refresh_tokens.md
[roles-schema]: ../../schemas/roles.md
[companies-schema]: ../../schemas/companies.md
[companies-internal]: ../../schemas/companies.md#內部公司辨識
[database-docs]: ../../../apps/server/docs/database.md
[環境設定]: ../../project/environments.md
[前端路由]: ../../../apps/web/docs/routing.md
[web-routing-logout]: ../../../apps/web/docs/routing.md#登出
[logout-contract]: ../../api-contracts/lineAuth/logout.md
[protected-rejection]: ../../api-contracts/lineAuth/login.md#受保護-api-的帳號狀態拒絕
[line-setup]: ../../runbooks/line-setup.md
[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策
[protected-api-permissions]: ./permissions.md#受保護-apimiddleware
