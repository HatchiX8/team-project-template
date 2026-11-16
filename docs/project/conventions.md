# LINE 售服系統共用規範

> 定義 LINE 售服系統 Web 與 Server 共用的 API 回應、錯誤、日期時間、分頁、Log 與前端儲存規則，讓各模組實作一致。
>
> **文件狀態：已核准。** 2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。前一版本：已核准。

## 適用範圍

適用於 LINE 售服系統的 `apps/web` 與 `apps/server`。資料庫與 Prisma 的命名、基礎稽核欄位與時區語意以[資料庫規範]為準，本文件不重複定義。

## API 回應格式

所有 API 回應統一使用外層結構包裝，以 `success` 區分成功與失敗。

- 成功：

```json
{
  "success": true,
  "data": {}
}
```

- 失敗：

```json
{
  "success": false,
  "error": {
    "code": "CASE_NOT_FOUND",
    "message": "找不到回報單"
  }
}
```

- 沒有資料需回傳時，`data` 為 `null`；是否回傳資料由各端點契約決定，外層 success 與 data 仍須保留。

## HTTP 狀態碼

成功與失敗都必須回傳對應的 HTTP 狀態碼，不得一律回傳 200 再以 `success` 判斷。

| 狀態碼 | 類型 | 使用情境 |
|---|---|---|
| 200 | 成功 | 查詢、更新、刪除或其他操作成功 |
| 201 | 成功 | 新增資料成功；`data` 依端點契約回傳新增資料或 `null` |
| 400 | 失敗 | 請求資料錯誤或驗證失敗 |
| 401 | 失敗 | 未登入或登入已失效 |
| 403 | 失敗 | 已登入但無權限 |
| 404 | 失敗 | 資料不存在，或使用者無權得知其存在 |
| 429 | 失敗 | 請求過於頻繁 |
| 500 | 失敗 | 系統錯誤 |

- 不使用 204：204 不能帶回應內容，與統一外層結構衝突；新增成功維持 201，可依端點契約回 `"data": null`；更新、刪除等成功且無回傳資料時使用 200 與 `"data": null`。

## 錯誤處理

- 失敗回應的 `error` 必須包含 `code` 與 `message`。
- `code` 必須使用全大寫英文加底線，例如 `CASE_NOT_FOUND`、`BINDING_CODE_INVALID`，供程式判斷。
- `message` 使用繁體中文，可直接顯示給使用者。

### 共用錯誤碼與預設訊息

401、403、429 的共用錯誤回應使用下列錯誤碼與預設訊息：

| HTTP 狀態碼 | `error.code` | `error.message` 預設訊息 |
|---|---|---|
| 401 | `UNAUTHORIZED` | 請先登入或重新登入 |
| 403 | `FORBIDDEN` | 您沒有執行此操作的權限 |
| 429 | `TOO_MANY_REQUESTS` | 請求過於頻繁，請稍後再試 |

## 後端請求資料驗證

Server 使用 `zod` 驗證 `params`、`query` 與 `body`。技術選用原因見[系統架構的技術選用][validation-technology]。

- 共用驗證能力先採 Controller 呼叫的函式，不新增路由驗證 middleware；各模組保留自己的 schema 與欄位規則。
- 前後端各自執行驗證，不直接引用另一個 App 的內部程式；前端驗證不能取代後端驗證。
- 驗證成功時，共用函式回傳 schema 解析後、具有型別的資料，由 Controller 將所需資料交給 Service；不覆寫原始 `request.params`、`request.query` 或 `request.body`。
- 驗證失敗時，拋出 `ApplicationError("invalid-input", "請求資料格式錯誤")`，由全域錯誤處理回傳 HTTP 400、`error.code = INVALID_REQUEST` 與 `error.message = 請求資料格式錯誤`。
- 本階段沿用既有失敗外層，不新增欄位錯誤清單，也不直接回傳 Zod 的錯誤物件。
- 共用工具不自動執行 `trim`、數字轉換或決定未知欄位的處理方式；需要的轉換與未知欄位政策由各模組 schema 明確指定，並符合對應 API Contract。

## 日期與時間

- 資料庫儲存本地時間，依[資料庫規範]。
- API 傳遞日期時間必須使用含時區的 ISO 8601 格式，例如 `2026-10-06T14:30:00+08:00`。
- 僅表示日曆日期的 API 欄位使用有效的 `YYYY-MM-DD`，不附時間或時區。
- 畫面顯示使用 `YYYY/MM/DD HH:mm`。
- Web 與 Server 統一使用 `dayjs` 處理日期時間。

## 分頁

### 參數與驗證

- 請求參數使用 `page`（從 1 開始）與 `pageSize`；未提供時分別預設為 1 與 10。只有未提供參數才套用預設值，空字串不視為未提供。
- Query 參數只接受由半形數字 `0` 至 `9` 組成的十進位整數字串，允許前導零（例如 `001` 解析為 1）；不自動 `trim`，不接受正負號、小數點或科學記號。
- 解析後的 `page` 與 `pageSize` 必須是正的安全整數（不大於 `Number.MAX_SAFE_INTEGER`）。空字串、0、負數、小數、非數字、陣列、物件或超出安全整數範圍的輸入均視為無效。
- `pageSize` 最大 100；通過上述驗證後，大於 100 時以 100 計。不以截斷方式接受原本無效的輸入。
- 查詢偏移量為 `skip = (page - 1) * pageSize`，筆數為 `take = pageSize`；兩者皆使用套用預設值與上限後的參數。`skip` 超出安全整數範圍時，視為無效參數。
- 無效參數沿用[後端請求資料驗證]的失敗處理：拋出 `ApplicationError("invalid-input", "請求資料格式錯誤")`，回傳 HTTP 400、`INVALID_REQUEST` 與「請求資料格式錯誤」。

### 分頁結果

- 分頁資料放在成功回應的 `data` 內，包含 `items`、`total`、`page` 與 `pageSize`；`pageSize` 回傳套用上限後實際使用的值。
- `total` 是符合查詢條件及權限範圍的總筆數，不是當頁筆數。
- 有效頁碼超出資料範圍時回傳 HTTP 200、`items: []`，保留請求頁碼與符合條件的 `total`；不自動跳至最後一頁。

回應格式如下：

```json
{
  "success": true,
  "data": {
    "items": [],
    "total": 0,
    "page": 1,
    "pageSize": 10
  }
}
```

### 共用工具與模組責任

- 共用分頁工具負責參數解析、`skip`／`take` 計算與分頁結果組裝，不直接查詢資料庫。
- 各模組 Repository 負責資料查詢、總筆數計算及穩定排序；資料查詢與總筆數計算必須採用相同的篩選條件及權限範圍。
- 本章定義共用約定，不代表各業務 API 已接入分頁工具。

## Log

- 等級使用 `error`、`warn`、`info`、`debug`；正式環境只記錄 `info` 以上。
- 每筆 Log 必須包含時間、等級、請求 ID 與使用者 ID（未登入時省略使用者 ID）。
- Log 檔保留 30 天。
- 禁止寫入 Log 的資料：
  - LINE Channel Secret 與 Access Token
  - JWT
  - 公司綁定憑證（`binding_key`）與內部代碼
  - 客戶填寫的問題描述全文

## 前端儲存

`redux-persist` 會將資料保存至 localStorage，同一裝置的使用者都能讀取。禁止存入 localStorage 的資料：

- 公司綁定憑證（`binding_key`）與內部代碼
- Token
- 客戶與案件的詳細資料

## 回報單單號格式

- 格式為 `SR-` 加建立日期與當日流水號：`SR-YYYYMMDD-NNN`，例如 `SR-20261006-001`。
- 日期使用回報單建立當下的台灣時間（Asia/Taipei）。
- 當日流水號為 3 位數，不足補 0，每日從 `001` 重新起算。
- 單號建立後不得變更。

## 待確認事項

### 背景工作 Log 的追蹤資訊

**背景**

目前要求每筆 Log 包含請求 ID，但排程、啟動等背景工作可能沒有 HTTP 請求。[後端 Log 規範]也將此情境列為待確認；現有要求在這些情境的適用方式尚不明確。

**待決定問題**

沒有 HTTP 請求時應記錄哪些追蹤資訊，是否使用工作執行 ID，以及使用者 ID 的適用方式為何？本次僅記錄問題，不新增追蹤政策或推定既有欄位可省略。

**決策結果**

待確認；須於決策後另行同步 `apps/server/docs/logging.md`，該文件不在本次修改範圍。

## 關聯文件

- [資料庫規範]
- [後端 Log 規範][後端 Log 規範-來源]（`apps/server` 執行期檔案 Log 落地細節；草稿）
- [accessRecords 模組]（登入／API 超限等 DB 稽核；草稿）
- [系統架構]
- [專案概覽]

[資料庫規範]: ../../apps/server/docs/database.md
[後端 Log 規範]: ../../apps/server/docs/logging.md#一行格式與必要欄位
[後端 Log 規範-來源]: ../../apps/server/docs/logging.md
[accessRecords 模組]: ../modules/accessRecords/overview.md
[系統架構]: ./architecture.md
[validation-technology]: ./architecture.md#技術選用
[後端請求資料驗證]: #後端請求資料驗證
[專案概覽]: ./overview.md
