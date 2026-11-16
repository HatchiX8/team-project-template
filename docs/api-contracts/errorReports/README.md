# errorReports API Contract

> 回報單模組的 API 一覽與共用約定，供 `apps/web/src/app/reports` 串接與 `apps/server` 實作使用。各 API 的細節見個別文件。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策將儲存處理回覆、更新內部備註與設定是否繼續追蹤轉原廠三支 API 整併為 [update-error-report]（`PATCH /api/error-reports/:id`），同日工程師核准。先前版本：2026-11-06 依工程師決策調整無查看權限角色的檢查順序，並將轉原廠工單內容納入文字欄位規則，同日工程師核准。

## 適用範圍

- 適用：回報單（`project_reports`）、附件（`report_attachments`）、操作紀錄（`report_logs`）與轉原廠工單（`vendor_tickets`）的 API。
- 不適用：建單用的專案與設備選單，由 [projectManagement 提供][projectManagement-report-options]。
- 業務規則以模組文件為準：流程見 [flows.md]，權限見 [permissions.md]，資料規則見 [data-rules.md]。本目錄只描述介面，不另訂業務規則。

## API 一覽

路徑前綴為 `/api/error-reports`。路徑中的 `:id` 一律放在最後一段；除附件下載外，`:id` 都是回報單的 UUID（`project_reports.id`）。

| API | Method / Path | 操作 | 前端頁面 |
| --- | --- | --- | --- |
| [list-error-reports] | `GET /api/error-reports` | 查詢回報單列表（含分頁籤數量） | `reports/list` |
| [get-error-report-summary] | `GET /api/error-reports/summary` | 查詢統計卡數字 | `reports/list` |
| [get-error-report] | `GET /api/error-reports/:id` | 查詢回報單詳情 | `reports/[id]` |
| [list-report-assignees] | `GET /api/error-reports/assignees/:id` | 查詢派工候選人 | `reports/[id]` |
| [create-error-report] | `POST /api/error-reports` | 建立回報單（含附件） | `reports/new` |
| [accept-error-report] | `POST /api/error-reports/accept/:id` | 受理 | `reports/[id]` |
| [dispatch-error-report] | `POST /api/error-reports/dispatch/:id` | 派工／改派 | `reports/[id]` |
| [update-error-report] | `PATCH /api/error-reports/:id` | 更新處理回覆、內部備註或是否繼續追蹤轉原廠 | `reports/[id]` |
| [complete-error-report] | `POST /api/error-reports/complete/:id` | 結案 | `reports/[id]` |
| [reject-error-report] | `POST /api/error-reports/reject/:id` | 客戶駁回 | `reports/list`、`reports/[id]` |
| [download-report-attachment] | `GET /api/error-reports/attachments/:id` | 下載附件（`:id` 為附件 ID） | `reports/[id]` |
| [create-vendor-ticket] | `POST /api/error-reports/vendor-ticket/:id` | 建立轉原廠工單 | `reports/[id]` |
| [update-vendor-ticket] | `PATCH /api/error-reports/vendor-ticket/:id` | 修改轉原廠工單 | `reports/[id]` |
| [delete-vendor-ticket] | `DELETE /api/error-reports/vendor-ticket/:id` | 刪除轉原廠工單 | `reports/[id]` |

第一版不提供刪除回報單與刪除附件的 API（見 [permissions.md]）。

`/summary` 與 `/:id` 同為 `GET` 兩段路徑，實作時 `/summary` 必須註冊在 `/:id` 之前。`PATCH /api/error-reports/:id` 與轉原廠工單的 `PATCH /api/error-reports/vendor-ticket/:id` 段數不同，不會互相匹配。

## 共用約定

### 回應格式與錯誤

- 回應外層、日期時間格式、分頁參數與共用錯誤碼依 [LINE 售服系統共用規範][conventions]。
- 所有 API 都需要登入；未登入或憑證失效回 `401 UNAUTHORIZED`。
- 請求資料驗證失敗回 `400 INVALID_REQUEST`。
- 本模組共用的錯誤碼：

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 403 | `FORBIDDEN` | 角色或身分不能執行此操作 |
| 404 | `REPORT_NOT_FOUND` | 回報單不存在，或不在登入者的資料可見範圍內 |
| 400 | `REPORT_STATUS_INVALID` | 回報單目前狀態不允許此操作 |

各 API 的專屬錯誤碼列在個別文件。

### 資料可見範圍

- 各角色可見的回報單依 [permissions.md] 的「資料可見範圍」。
- 檢查依下列順序，任一步不通過即回應，不再往下檢查：
  1. 登入者的角色沒有回報單查看權限（目前為 `analyst`，見 [permissions.md]「資料可見範圍」）時，所有回報單 API 一律回 `403 FORBIDDEN`。
  2. 回報單不存在，或不在登入者可見範圍內時，回 `404 REPORT_NOT_FOUND`；兩者回應相同，不透露該單是否存在。
  3. 回報單在可見範圍內，但登入者的角色或身分不能執行此操作時，回 `403 FORBIDDEN`。
- 列表與統計只納入可見範圍內的回報單。
- `403 FORBIDDEN` 依[共用規範][conventions]；`401 UNAUTHORIZED` 只用於未登入或登入已失效。

### 文字欄位

- 下列欄位先去除前後空白，再檢查是否為空字串，並儲存去除後的值（見 [data-rules.md]）：
  - 回報單：`content`（問題描述）、`issueReason`、`resolutionResult`、`internalReply`、`reason`（駁回原因）。
  - 轉原廠工單：`content`（工單內容），見 [create-vendor-ticket]、[update-vendor-ticket]。
- 去除後為空字串時回 `400 INVALID_REQUEST`。

### 狀態轉換 API 的寫入方式

- 受理、派工、結案與駁回各自是獨立 API，不提供以通用欄位直接改 `status` 或 `accepter_id` 的方式。
- 上述四個操作成功時，必須在同一交易中新增一筆 [`report_logs`][report_logs-schema]，`type` 依序為 `accept`、`dispatch`、`complete`、`reject`。`user_id` 在 `dispatch` 時為被指派者，其餘為執行者；寫入規則見 [flows.md]「操作紀錄」。
- 建立回報單也在同一交易新增一筆 `type = create` 的紀錄，見 [create-error-report]。
- 狀態條件以「條件式更新」檢查，例如受理只更新 `status = 'pending'` 的列；同時操作時，後送出的請求回 `REPORT_STATUS_INVALID`。
- LINE 通知在交易成功後觸發，通知失敗不回滾回報單異動；觸發對象與 `message_send_count` 計數見 [flows.md]。

### 回應資料

- 狀態轉換與更新類 API 成功時，`data` 回傳更新後的回報單詳情，格式同 [get-error-report]，前端不必再查一次。
- 刪除轉原廠工單成功時同樣回傳回報單詳情。

## 關聯文件

- [flows.md]：流程、狀態轉換與通知。
- [permissions.md]：角色權限與可見範圍。
- [data-rules.md]：欄位驗證、附件限制與生命週期。
- [`project_reports` schema][project_reports-schema]：回報單欄位。
- [`report_attachments` schema][report_attachments-schema]：附件欄位。
- [`report_logs` schema][report_logs-schema]：操作紀錄欄位。
- [`vendor_tickets` schema][vendor_tickets-schema]：轉原廠工單欄位。
- [LINE 售服系統共用規範][conventions]：回應格式、錯誤、日期與分頁。

[list-error-reports]: ./list-error-reports.md
[get-error-report-summary]: ./get-error-report-summary.md
[list-report-assignees]: ./list-report-assignees.md
[get-error-report]: ./get-error-report.md
[create-error-report]: ./create-error-report.md
[accept-error-report]: ./accept-error-report.md
[dispatch-error-report]: ./dispatch-error-report.md
[update-error-report]: ./update-error-report.md
[complete-error-report]: ./complete-error-report.md
[reject-error-report]: ./reject-error-report.md
[download-report-attachment]: ./download-report-attachment.md
[create-vendor-ticket]: ./create-vendor-ticket.md
[update-vendor-ticket]: ./update-vendor-ticket.md
[delete-vendor-ticket]: ./delete-vendor-ticket.md
[flows.md]: ../../modules/errorReports/flows.md
[permissions.md]: ../../modules/errorReports/permissions.md
[data-rules.md]: ../../modules/errorReports/data-rules.md
[projectManagement-report-options]: ../../modules/projectManagement/flows.md#客戶建單的可選清單
[project_reports-schema]: ../../schemas/project_reports.md
[report_attachments-schema]: ../../schemas/report_attachments.md
[report_logs-schema]: ../../schemas/report_logs.md
[vendor_tickets-schema]: ../../schemas/vendor_tickets.md
[conventions]: ../../project/conventions.md
