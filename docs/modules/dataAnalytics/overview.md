# dataAnalytics（統計分析）

> 說明統計、分析與報表模組的目的、責任與邊界。
>
> **文件狀態：已核准。** 2026-11-10 工程師核准本輪統計分析修訂。 前一版本已核准。

## 適用範圍

- 適用：統計、分析、報表的查詢、畫面呈現與匯出。
- 不適用：原始業務資料的建立與狀態變更（由 [projectManagement]、[errorReports] 等負責）。

## 目的

依業務資料提供彙總視圖與報表，支援管理與營運檢視。

## 責任

- 提供第一階段報表（指標定義見 [data-rules.md]「指標定義」）：

  | 報表 | 內容 |
  | --- | --- |
  | 回報單件數 | 期間內建立的回報單件數 |
  | 平均接單時數 | 期間內建立的回報單從建立到接單的平均時數 |
  | 逾時未接單次數 | 期間內建立、超過 15 分鐘才接單或仍未接單的回報單件數 |

- 篩選維度為公司、專案、期間；結果依使用者選擇的一種分組（公司、專案或月份）呈現（見 [flows.md]）。
- 一律即時查詢，不提供排程報表，不建立彙總表或快照表。
- 匯出格式為 Excel（`.xlsx`），直接下載，只含彙總數字。

## 邊界與不負責事項

- 負責：讀取／彙總既有資料以產生統計與報表。
- 不負責：修改回報單或專案狀態、寫入業務主檔、資安稽核政策本身。
- 不提供回報單明細查詢或匯出；明細查看依 [errorReports] 權限。

## 主要角色

| 角色 | 與本模組的關係 |
| --- | --- |
| 分析人員、系統管理員 | 查看及匯出全部專案的統計 |
| 其他角色 | 不可使用本模組 |

角色範圍詳見 [permissions.md]。

## 上下游

| 方向 | 模組／系統 | 說明 |
| --- | --- | --- |
| 上游 | [errorReports]、[projectManagement]、[orgMaintenance] | 第一階段報表的資料來源：回報單、專案、公司 |
| 下游 | 無 | 不寫回業務主檔 |

## 關聯文件

- [flows.md]：查詢、匯出與例外流程。
- [data-rules.md]：指標定義、篩選驗證與資料來源。
- [permissions.md]：角色權限與可見範圍。
- [errorReports]：回報單來源資料。
- [orgMaintenance]：公司來源資料。
- [projectManagement]：專案與專案負責人來源資料。

[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[errorReports]: ../errorReports/overview.md
[orgMaintenance]: ../orgMaintenance/overview.md
[projectManagement]: ../projectManagement/overview.md
