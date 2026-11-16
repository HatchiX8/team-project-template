# 後端 Log 規範

> 說明後端應用程式寫入檔案的 Log：路徑、等級、必要欄位、保留與禁止內容。
>
> **文件狀態：草稿。** 待工程師核准後始為正式實作依據。跨 App 的 Log 原則以已核准的[共用規範][共用規範]為準；本文件補充後端落地細節。

## 用途與常用做法

記錄一筆 Log 時，先選擇適當等級，再依下方約定附上時間與追蹤資訊，並避開敏感內容。本文件適用 `apps/server` 寫入本機／容器檔案系統的應用程式 Log。

| 名詞 | 說明 |
| --- | --- |
| 執行期 Log | 程式執行時寫入 `apps/server/logs` 的檔案紀錄 |
| 稽核紀錄 | 落在 DB 的 `login_records`／`api_request_records` 等業務軌跡 |
| 請求 ID | 單一 HTTP 請求的追蹤識別，用於串起同一次請求的多筆 Log |
| 工作執行 ID | 背景工作或排程單次執行的追蹤識別；無 HTTP 請求時用來串起同一次執行的多筆 Log |

以下內容不在本文件定義：

- 資料庫內的登入／API 請求稽核表：見 [accessRecords 模組][accessRecords] 與對應 schema。
- `apps/web` 前端 Log（若有，另訂）。

## 長期原則

- Log 應能協助追查問題：辨識發生時間、嚴重程度與相關請求或工作執行。
- 禁止寫入憑證、密碼或其他敏感內容；不預設記錄完整 request body。
- 執行期產生的 Log 不得提交版本庫；輸出目錄只放 Log，不是業務原始碼或模組實作目錄。
- 不得以執行期 Log 取代必須落庫的稽核需求；檔案 Log 與 DB 稽核的保留／清理分開處理。
- Log 寫入失敗不得阻斷主請求或背景工作的業務結果。

## 專案設定與約定

### 路徑、等級與保留

| 項目 | 專案約定 |
| --- | --- |
| 檔案位置 | `apps/server/logs/`（目錄可由環境變數 `LOG_DIR` 覆寫，見[環境設定][環境設定]）；不依環境分子目錄 |
| 檔名 | `app-YYYY-MM-DD.log`（日期依 `Asia/Taipei`） |
| 版本控制 | `.gitignore` 忽略執行期輸出；空目錄是否保留依維運慣例 |
| 正式環境 | 只記錄 `info` 以上（含 `info`、`warn`、`error`） |
| 非正式環境 | 預設可輸出 `debug`；最低等級由 `LOG_LEVEL` 控制（見[環境設定][環境設定]） |
| 保留時間 | 30 天（共用規範） |
| 過期檔案清理 | 可由 dataCleanup／維運程序執行，與 DB 稽核表清理分開 |
| 輪替 | 依日切檔；日期邊界為 `Asia/Taipei`；不另做依檔案大小切檔 |

| 等級（由低到高） | 用途 |
| --- | --- |
| `debug` | 開發除錯細節 |
| `info` | 一般運行資訊 |
| `warn` | 可恢復或需注意的異常 |
| `error` | 錯誤與失敗 |

### 一行格式與必要欄位

每筆 Log 為 **JSON 一行一筆**。必要欄位與鍵名如下：

| 鍵名 | 說明 |
| --- | --- |
| `time` | 建議含時區或可還原為本地時區的時間戳 |
| `level` | `error`／`warn`／`info`／`debug` |
| `requestId` | 有 HTTP 請求時填請求 ID；無 HTTP 請求時同鍵填工作執行 ID 或等價追蹤 ID |
| `userId` | 已登入或有對應使用者時必填；未登入或無對應使用者時省略該鍵 |
| `message` | 本筆 Log 的說明文字 |

範例：

```json
{
  "time": "2026-10-08T09:30:00+08:00",
  "level": "info",
  "requestId": "…",
  "userId": "…",
  "message": "…"
}
```

### 禁止寫入的內容

以下資料禁止寫入執行期 Log（與共用規範一致）：

- LINE Channel Secret 與 Access Token
- JWT
- 公司綁定憑證（`binding_key`）與內部代碼
- 客戶填寫的問題描述全文

其他敏感欄位（密碼等）同樣禁止；完整清單可隨 bindingCredentials／infoSecurity 再擴充。

### 高頻路徑

- 健康檢查成功路徑不寫執行期 Log。
- 健康檢查失敗仍可記錄 `warn` 或 `error`。
- 其他 API 路徑依本文件一般規則記錄。

### 寫入失敗

執行期 Log 寫入失敗時，不阻斷 HTTP 主請求或背景工作的業務結果（成功或失敗回應照常）。

### 與資料庫稽核的分工

| 類型 | 存放 | 規範位置 |
| --- | --- | --- |
| 執行期診斷／追蹤 | `apps/server/logs` 檔案 | 本文件 |
| 登入成功／失敗 | `login_records` | schema＋[accessRecords data-rules][accessRecords-data-rules] |
| API 超限聚合 | `api_request_records` | 同上 |

## 關聯文件

- [共用規範][共用規範]：跨 App 的 Log 原則（已核准）。
- [環境設定][環境設定]：`LOG_DIR`、`LOG_LEVEL`、時區。
- [accessRecords 模組][accessRecords]：登入／API 超限等 DB 稽核。
- [`login_records` schema][login_records-schema]：登入紀錄表結構。
- [`api_request_records` schema][api_request_records-schema]：API 超限聚合表結構。

[共用規範]: ../../../docs/project/conventions.md
[環境設定]: ../../../docs/project/environments.md
[accessRecords]: ../../../docs/modules/accessRecords/overview.md
[accessRecords-data-rules]: ../../../docs/modules/accessRecords/data-rules.md
[login_records-schema]: ../../../docs/schemas/login_records.md
[api_request_records-schema]: ../../../docs/schemas/api_request_records.md
