# accessRecords（存取紀錄模組）

> 說明登入紀錄與 API 超限聚合紀錄的用途、責任與模組邊界。本模組管理資料庫稽核紀錄，不是執行期檔案 Log。
>
> **文件狀態：已核准。** 

## 用途

以資料庫紀錄保留登入結果與 API 請求超限軌跡，供稽核、問題排查與濫用觀察。

## 適用範圍

本模組負責：

- 定義 `login_records` 與 `api_request_records` 的寫入時機與資料規則（見 [data-rules.md]）。
- 管理兩類紀錄的欄位業務語意與查詢邊界。
- 提供稽核紀錄查詢（角色與資料範圍見 [permissions.md]）。

本模組不負責：

- 執行期檔案 Log 的實作與保存（見 [後端 Log 規範][logging-docs]）；與本模組的資料庫紀錄分開管理。
- 舊紀錄的清理排程與刪除方式；由 [dataCleanup] 依 [ADR-0002] 等保留政策執行。
- 統計報表呈現（[dataAnalytics]）。
- 資安告警策略（[infoSecurity]）。
- [bindingCredentials] 的驗證嘗試（不記入 accessRecords）。

## 紀錄類型

| 紀錄 | 資料表 | 說明 |
| --- | --- | --- |
| 登入紀錄 | [`login_records`][login_records-schema] | 每次登入成功或失敗的結果 |
| API 超限聚合紀錄 | [`api_request_records`][api_request_records-schema] | 同一分鐘窗內超過閾值的 API 請求聚合結果 |

寫入條件、生命週期與一致性見 [data-rules.md]；處理步驟見 [flows.md]。

## 主要角色

系統自動寫入兩類紀錄。查詢僅限系統管理員；一般人員與公司管理員不可查。細節見 [permissions.md]。

## 上下游關係

| 方向 | 模組／系統 | 關係 |
| --- | --- | --- |
| 上游 | [lineAuth]、各 API | 登入結果或 API 請求觸發寫入 |
| 下游 | [dataAnalytics] | 讀取紀錄做統計 |
| 下游 | [dataCleanup] | 依保留政策清理 |
| 關聯 | 執行期 Log | 診斷資訊；規則見 [後端 Log 規範][logging-docs] |

## 關聯文件

- [flows.md]：寫入、查詢與失敗處理步驟。
- [data-rules.md]：寫入條件、聚合、唯一性與生命週期。
- [permissions.md]：查詢角色與操作限制。
- [`api_request_records` schema][api_request_records-schema]：API 超限表結構。
- [`login_records` schema][login_records-schema]：登入紀錄表結構。
- [後端 Log 規範][logging-docs]：執行期檔案 Log。
- [ADR-0002]：稽核紀錄與附件保留天數。
- [dataAnalytics]：統計報表。
- [dataCleanup]：到期清理。
- [infoSecurity]：資安相關能力。
- [lineAuth]：登入上游。
- [bindingCredentials]：憑證驗證（不記入本模組）。

[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[api_request_records-schema]: ../../schemas/api_request_records.md
[login_records-schema]: ../../schemas/login_records.md
[logging-docs]: ../../../apps/server/docs/logging.md
[ADR-0002]: ../../decisions/ADR-0002-audit-log-attachment-retention.md
[dataAnalytics]: ../dataAnalytics/overview.md
[dataCleanup]: ../dataCleanup/overview.md
[infoSecurity]: ../infoSecurity/overview.md
[lineAuth]: ../lineAuth/overview.md
[bindingCredentials]: ../bindingCredentials/overview.md
