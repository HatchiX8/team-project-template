# accessRecords — 權限

> 定義登入紀錄與 API 超限聚合紀錄的查詢角色、資料範圍與操作限制。
>
> **文件狀態：已核准。**

## 適用範圍

適用於 `login_records` 與 `api_request_records` 的查詢與操作限制。

共同原則：

- 紀錄由系統自動寫入；寫入與生命週期見 [data-rules.md]。
- 不開放任何角色手動新增、修改或刪除；到期清理由 [dataCleanup] 執行。
- 本模組不提供稽核紀錄匯出。
- 執行期 Log 檔案存取不屬於本模組權限範圍；規範見 [後端 Log 規範][logging-docs]。

## 角色權限

| 操作 | 一般人員 | 公司管理員 | 系統管理員 |
| --- | --- | --- | --- |
| 查看登入紀錄 | 不可 | 不可 | 可（全部，含無 `user_id` 的列） |
| 查看 API 超限紀錄 | 不可 | 不可 | 可 |
| 手動新增或修改紀錄 | 不可 | 不可 | 不可 |
| 手動刪除紀錄 | 不可 | 不可 | 不可 |
| 匯出紀錄 | 不可 | 不可 | 不可 |

## 資料可見範圍

- 僅系統管理員可查 `login_records` 與 `api_request_records`。
- 系統管理員可見：所有公司的登入紀錄（含無 `user_id`）、全部 API 超限聚合紀錄，以及完整的 `ip` 與 `user_agent`（不遮罩）。
- 一般人員與公司管理員不具備本模組任何查詢權限，包含本人的登入紀錄。

## 拒絕情境

| 情境 | 處理 |
| --- | --- |
| 一般人員查詢本人或他人的稽核紀錄 | 拒絕 |
| 公司管理員查詢登入紀錄或 API 超限紀錄 | 拒絕 |
| 任一角色要求手動新增、修改或刪除紀錄 | 拒絕 |
| 任一角色要求匯出紀錄 | 拒絕 |
| 要求透過本模組存取執行期 Log 檔案 | 拒絕（不屬本模組權限範圍） |

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：查詢與寫入步驟。
- [data-rules.md]：資料規則。
- [dataCleanup]：到期清理。
- [後端 Log 規範][logging-docs]：執行期檔案 Log。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[dataCleanup]: ../dataCleanup/overview.md
[logging-docs]: ../../../apps/server/docs/logging.md
