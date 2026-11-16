# 下載回報單附件

> 依附件 ID 下載檔案內容。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策明確規定 `403` 只用於沒有回報單查看權限的角色，同日工程師核准。

## 適用範圍

供 `reports/[id]` 的附件預覽與下載使用。附件清單由 [get-error-report] 提供。共用約定見 [API 一覽][readme]。

## Endpoint

`GET /api/error-reports/attachments/:id`

此處的 `:id` 是附件 ID（`report_attachments.id`，整數），不是回報單 UUID。

## Request

| 位置 | 欄位 | 型別 | 必填 | 說明 |
| --- | --- | --- | --- | --- |
| Path | `id` | 整數字串 | 是 | 附件 ID |

## Response

- 成功回 `200`，Body 為檔案內容，不使用 JSON 外層。
- `Content-Type` 為附件的 `mime_type`。
- `Content-Disposition` 帶原始檔名，並以 RFC 5987 格式支援中文檔名。
- 失敗時仍回 JSON 失敗格式。

## 驗證條件

- `id` 必須是正整數。

## 權限

- 能查看所屬回報單的使用者才能下載（見 [permissions.md]「下載附件」）。
- 角色沒有回報單查看權限時回 `403 FORBIDDEN`；所屬回報單不在可見範圍內時，視同附件不存在，回 `404 ATTACHMENT_NOT_FOUND`。檢查順序見 [API 一覽][readme]「資料可見範圍」。

## Error Code

| HTTP | `error.code` | 情境 |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | `id` 格式錯誤 |
| 403 | `FORBIDDEN` | 角色沒有回報單查看權限（目前為 `analyst`） |
| 404 | `ATTACHMENT_NOT_FOUND` | 附件不存在、所屬回報單不在可見範圍內、實體檔已不存在或已被逾齡清理 |

## 行為約定

- 唯讀，不改變任何資料。
- 不在回應中揭露伺服器存放路徑。
- 附件逾齡清理依 [ADR-0002]，清理後回 `ATTACHMENT_NOT_FOUND`。

## 範例

```http
GET /api/error-reports/attachments/31
```

```http
HTTP/1.1 200 OK
Content-Type: image/png
Content-Disposition: attachment; filename*=UTF-8''%E9%8C%AF%E8%AA%A4%E7%95%AB%E9%9D%A2.png
```

## 關聯文件

- [API 一覽][readme]：共用約定。
- [`report_attachments` schema][report_attachments-schema]：附件欄位。
- [ADR-0002]：附件保留期限。

[readme]: ./README.md
[get-error-report]: ./get-error-report.md
[permissions.md]: ../../modules/errorReports/permissions.md
[report_attachments-schema]: ../../schemas/report_attachments.md
[ADR-0002]: ../../decisions/ADR-0002-audit-log-attachment-retention.md
