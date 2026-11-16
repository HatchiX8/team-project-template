# dataAnalytics — 資料規則

> 說明統計分析模組的指標定義、篩選驗證與資料來源。本模組沒有專屬 schema；來源表欄位見各業務 schema，本檔不重列型別／可空／預設／DB 約束。
>
> **文件狀態：已核准。** 2026-11-10 工程師核准本輪統計分析修訂。 前一版本已核准。核准紀錄：依統計分析 API Contract 討論決策調整接單時間來源與期間上限。

## 適用範圍

dataAnalytics 讀取的業務資料語意與統計口徑。本模組不擁有業務主檔，也不建立彙總表或快照表。

## 相關資料表

| 表 | Schema | 用途 |
| --- | --- | --- |
| `project_reports` | [`project_reports` schema][project_reports-schema]（[errorReports] 擁有） | 回報單建立時間、狀態 |
| `report_logs` | [`report_logs` schema][report_logs-schema]（[errorReports] 擁有） | 受理事件時間 |
| `projects` | [`projects` schema][projects-schema]（[projectManagement] 擁有） | 回報單所屬專案與所屬公司 |
| `companies` | [`companies` schema][companies-schema]（[orgMaintenance] 擁有） | 公司 |

## 指標定義

- 所有指標以**期間內建立**（`project_reports.create_time`）的回報單為統計對象。
- 時間計算全天 24 小時，不扣除非上班時間。
- 接單時間取該回報單在現行 `report_logs` 中最早的 `type = accept` 事件的 `create_time`。受理事件依 [errorReports 資料規則][errorReports-data-rules] 寫入。
- 已受理但缺少受理事件的回報單仍計入回報單件數，排除於平均接單時數與逾時未接單次數。

| 指標 | 定義 |
| --- | --- |
| 回報單件數 | 統計對象的件數 |
| 平均接單時數 | 已接單的統計對象，從建立到接單的平均時數 |
| 逾時未接單次數 | 統計對象中，建立後超過 15 分鐘才接單，或目前仍未接單且建立已超過 15 分鐘的件數；不受逾時通知成功或失敗影響 |

- 平均接單時數沒有可計算的樣本時為 `null`。

## 驗證

- 篩選維度只有公司、專案、期間。
- 期間為選填；起日與訖日兩欄皆空時，統計本月 1 日至今天。只填其中一欄時拒絕查詢並提示補齊。
- 期間的起日與訖日都包含當天，以台北時間（`Asia/Taipei`，見 [環境設定][environments-timezone]）判斷日期邊界。
- 期間上限為一曆年。最晚訖日為起日加一曆年後減一天。超過時拒絕。
- 起日晚於訖日時拒絕。
- 指定的公司或專案不存在，或指定專案不屬於指定公司時拒絕。
- 公司候選須至少有一個專案，公司與專案候選均不限狀態。只指定存在但沒有專案的公司且其他條件有效時，查詢與匯出產生空彙總。
- 選擇公司後，專案選項限縮至該公司的專案。公司未指定時，不增加公司篩選限制。
- 切換公司時，若已選專案不屬於新的公司範圍則清空；仍符合範圍時保留。
- 分組方式必須為依公司、依專案、依月份其中一種。

## 唯一性語意

本模組沒有自有業務實體，不定義唯一鍵。

## 生命週期

- 一律即時查詢，不保存統計結果或匯出檔，本模組沒有自有資料生命週期。
- 第一版不搬移或清理回報單列。統計以現行 `project_reports` 的回報單為母體，從現行 `report_logs` 取得受理時間，且不合併歷史封存表。資料清理範圍見 [dataCleanup 資料規則][dataCleanup-data-rules]。

## 狀態機

無業務狀態機，也沒有報表工作或匯出任務狀態；語意見 [flows.md]。

## 跨表一致性

- 統計結果應可追溯至來源模組的資料定義；不得在本模組重新定義來源欄位語意或狀態含義。
- 公司維度依回報單所屬專案的 `projects.company_id` 判斷。

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：流程。
- [permissions.md]：權限。
- [dataCleanup]：資料清理。
- [errorReports]：回報單。
- [orgMaintenance]：公司。
- [projectManagement]：專案。
- [環境設定][environments-timezone]：時區。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[permissions.md]: ./permissions.md
[dataCleanup]: ../dataCleanup/overview.md
[dataCleanup-data-rules]: ../dataCleanup/data-rules.md
[errorReports]: ../errorReports/overview.md
[errorReports-data-rules]: ../errorReports/data-rules.md
[orgMaintenance]: ../orgMaintenance/overview.md
[projectManagement]: ../projectManagement/overview.md
[project_reports-schema]: ../../schemas/project_reports.md
[report_logs-schema]: ../../schemas/report_logs.md
[projects-schema]: ../../schemas/projects.md
[companies-schema]: ../../schemas/companies.md
[environments-timezone]: ../../project/environments.md#時區
