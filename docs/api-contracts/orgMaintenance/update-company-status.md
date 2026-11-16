# 更新公司狀態

> 共用端點處理啟用、停用與再啟用公司，保留既有 Key 與關聯資料。
>
> **文件狀態：已核准。** 2026-11-05 依 DEC-009～DEC-022 同步適用決策，來源見 [入口]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍與 Endpoint

`PATCH /api/companies/:companyId/status`。manager、admin 可操作全部公司，內部公司不可停用；不因 admin 為最高權限而略過停用限制。

## Request 與驗證

| 位置 | 欄位 | 型別 | 必填／限制 |
| --- | --- | --- | --- |
| path | companyId | string | 必填，合法 UUID |
| body | status | string | 必填，只接受 active、disabled |

無 query；body 只接受 status。pending、null、空字串、前後空白或其他欄位回 INVALID_REQUEST。公司名稱與顯示名稱不混入本端點。

```json
{"status":"disabled"}
```

## 狀態與行為約定

| 目前狀態 | 目標 | 行為 |
| --- | --- | --- |
| pending | active | 啟用 |
| pending | disabled | 通過停用檢查後停用 |
| active | disabled | 通過停用檢查後停用 |
| disabled | active | 再啟用，沿用原 Key |
| active | active | 已達目標，回 200、不再異動 |
| disabled | disabled | 已達目標，回 200、不再異動 |

任何狀態都不能透過更新改回 pending。重送仍須通過當下認證、角色授權與請求驗證；不可把此行為當成免登入的重試。

實際停用前於寫入操作內確認：

1. 不是內部公司。
2. 該公司所有專案均為 disabled。
3. 該公司沒有未結回報單：pending、processing，或 completed 且 completeTime 起 24 小時內、rejectQuota 大於 0。

檢查使用最新 DB，不以列表 activeProjectCount 或前端按鈕狀態作準；並行請求不可破壞停用前提。上列拒絕的先後順序依 DEC-011 確認；內部公司由後端比對集中固定 UUID 判定，不存 isInternal 欄位。

成功僅修改公司 status 與更新稽核，不清使用者綁定、專案或 Key；不撤銷 refresh、不取消整間公司的 rich menu。停用／pending 公司的登入與綁定由 lineAuth 拒絕。實際更新同欄位以最後成功寫入為準；目標已達成的重送不改稽核，也不重複副作用。

## Response

HTTP 200；`data: null`，包含狀態重送成功情境。

```json
{"success":true,"data":null}
```

## Error Code

| HTTP | code | 條件 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | ID、status、body 或未知欄位不符規定 |
| 404 | COMPANY_NOT_FOUND | 查無公司 |
| 400 | INTERNAL_COMPANY_DISABLE_FORBIDDEN | 嘗試停用內部公司 |
| 400 | COMPANY_HAS_ACTIVE_PROJECTS | 實際停用時仍有 active 專案 |
| 400 | COMPANY_HAS_OPEN_REPORTS | 實際停用時仍有未結回報單 |
| 401 | UNAUTHORIZED | access 無效／過期 |
| 403 | FORBIDDEN | 角色不足 |
| 429 | TOO_MANY_REQUESTS | 共用限流觸發 |
| 500 | INTERNAL_SERVER_ERROR | 檢查或更新失敗 |

訊息與認證例外見 [common.md]。範例：

```json
{"success":false,"error":{"code":"COMPANY_HAS_ACTIVE_PROJECTS","message":"公司仍有啟用中的專案，無法停用"}}
```

確認窗寫入失敗保留列表並提示原因；成功後重取目前列表，重取失敗不能當作停用失敗或自動重送。

[入口]: ./README.md
[common.md]: ./common.md
