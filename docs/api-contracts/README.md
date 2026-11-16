# API Contract

人工維護並經工程師核准的 API 介面來源放在：

```text
docs/api-contracts/<module-name>/<api-name>.md
```

每份 Contract 至少應涵蓋 Endpoint、Request、Response、驗證條件、Error Code、權限、行為約定與範例。`openapi/` 中的規格是衍生物，不應作為另一份獨立手動維護的來源。

## 模組契約

| 模組 | 入口 | 狀態 |
| --- | --- | --- |
| 專案管理（projectManagement） | [19 支端點與共通規則][project-management-api] | 專案管理頁 17 支已完成實作串接；建單選單 2 支為草稿，未實作 |
| 維護模組（orgMaintenance） | [端點、決策與待確認事項](./orgMaintenance/README.md) | 已完成實作串接 |
| 統計分析（dataAnalytics） | [候選選項、統計查詢與 Excel 匯出][data-analytics-api] | 已完成文件建置 |
| 存取紀錄模組（accessRecords） | [端點與共用約定](./accessRecords/README.md) | 已核准；未實作或串接 |

各契約的草稿／核准狀態以文件自身標記為準。本索引不代表契約或程式已完成核准。

[project-management-api]: ./projectManagement/README.md
[data-analytics-api]: ./dataAnalytics/README.md
