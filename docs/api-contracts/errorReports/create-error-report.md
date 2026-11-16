# 建立回報單

> 建立一張回報單，附件在同一個請求中一起送出。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策同步可見範圍、文字欄位、處理回覆、派工說明、建立操作紀錄與系統管理者測試建單等規則後，同日工程師核准。

## 適用範圍

供 `reports/new` 送出表單使用。可選的專案與設備清單由 [projectManagement 提供][projectManagement-report-options]，本 API 仍須重新驗證。共用約定見 [API 一覽][readme]。

## Endpoint

`POST /api/error-reports`

`Content-Type: multipart/form-data`

## Request

| 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- |
| `projectId` | string（UUID） | 是 | 專案 ID |
| `equipmentId` | 整數字串 | 是 | 設備 ID（`project_equipments.id`） |
| `content` | string | 是 | 問題描述 |
| `files` | file，可重複 | 否 | 附件，0 至 5 個 |

回報人一律為登入者本人，不由請求指定；系統管理者建單供系統測試使用（見 [data-rules.md]）。

## Response

成功回 `201`，`data` 同 [get-error-report]。

## 驗證條件

- `projectId` 對應的專案必須存在且為 `active`。
- 客戶只能選自己公司（`users.company_id`）底下的專案。
- `equipmentId` 對應的設備必須屬於 `projectId` 的專案。
- `content` 去除前後空白後不可為空字串，並儲存去除後的值（見 [API 一覽][readme]「文字欄位」）。
- 附件的副檔名、單檔大小（≤ 20MB）與數量（≤ 5）依 [data-rules.md]。

## 權限

- 客戶、系統管理者可建立；其他角色回 `403 FORBIDDEN`（見 [permissions.md]）。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | 欄位缺漏或格式錯誤 |
| 400 | `PROJECT_NOT_AVAILABLE` | 專案不存在、為 `disabled`，或客戶無權在該專案建單 |
| 400 | `EQUIPMENT_NOT_IN_PROJECT` | 設備不存在或不屬於所選專案 |
| 400 | `ATTACHMENT_TYPE_NOT_ALLOWED` | 附件副檔名不在允許清單 |
| 400 | `ATTACHMENT_TOO_LARGE` | 單檔超過 20MB |
| 400 | `ATTACHMENT_LIMIT_EXCEEDED` | 附件超過 5 個 |
| 403 | `FORBIDDEN` | 角色不能建立回報單 |

## 行為約定

1. 驗證通過後產生單號 `code`（格式見 [`project_reports` schema][project_reports-schema]）。
2. 在同一交易中建立回報單、附件列與操作紀錄；回報單初始值依 [flows.md] 正常流程第 1 步（`status = pending`、`accepter_id = NULL`、`reject_quota = 1` 等）。操作紀錄為 `report_logs`（`type = create`，`user_id` 與 `create_id` 都是登入者）。
3. 交易失敗時，必須刪除本次已寫入的實體檔，不留下沒有對應資料列的檔案。
4. 交易成功後，以 LINE 通知該專案接單人，並計入 `message_send_count`（見 [flows.md]）。
5. 上傳的 SQL 檔只存檔，系統禁止執行其內容。

## 範例

```http
POST /api/error-reports
Content-Type: multipart/form-data; boundary=----boundary

------boundary
Content-Disposition: form-data; name="projectId"

c3d1...
------boundary
Content-Disposition: form-data; name="equipmentId"

12
------boundary
Content-Disposition: form-data; name="content"

揀貨站排程後，新任務一直沒有自動派發給 AGV。
------boundary
Content-Disposition: form-data; name="files"; filename="錯誤畫面.png"
Content-Type: image/png

(binary)
------boundary--
```

```json
{
  "success": false,
  "error": {
    "code": "EQUIPMENT_NOT_IN_PROJECT",
    "message": "所選設備不屬於此專案"
  }
}
```

範例中的 ID 以 `...` 省略；錯誤訊息文字僅為示意。

## 關聯文件

- [API 一覽][readme]：共用約定。
- [data-rules.md]：建單驗證與附件限制。
- [flows.md]：建單流程與 LINE 通知。

[readme]: ./README.md
[get-error-report]: ./get-error-report.md
[data-rules.md]: ../../modules/errorReports/data-rules.md
[flows.md]: ../../modules/errorReports/flows.md
[permissions.md]: ../../modules/errorReports/permissions.md
[project_reports-schema]: ../../schemas/project_reports.md
[projectManagement-report-options]: ../../modules/projectManagement/flows.md#客戶建單的可選清單
