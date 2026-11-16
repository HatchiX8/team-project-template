# 模組文件

每個模組建立獨立目錄（目錄名使用兩個英文單詞的小駝峰，例如 `lineAuth`）：

```text
docs/modules/<moduleName>/
├─ overview.md
├─ flows.md
├─ data-rules.md
└─ permissions.md
```

- `overview.md`：目的、責任、邊界、主要角色、上下游與不負責事項。
- `flows.md`：正常流程、例外流程、狀態變化與跨模組互動。
- `data-rules.md`：模組資料規則（驗證、唯一性語意、生命週期、狀態機、跨表一致性）；個別資料表欄位定義見 [`docs/schemas`](../schemas/README.md)，本檔只連結不重列。
- `permissions.md`：角色權限、資料可見範圍、操作限制與拒絕情境。

## 模組一覽

| 中文模組 | 目錄（英文） | 內容摘要 | 狀態 |
| --- | --- | --- | --- |
| LINE 身分驗證 | [`lineAuth`](./lineAuth/overview.md) | LIFF 登入、綁定、access／refresh JWT | 草稿 |
| 回報單模組 | [`errorReports`](./errorReports/overview.md) | 錯誤回報單、附件 | 草稿 |
| 專案管理 | [`projectManagement`](./projectManagement/overview.md) | 專案、專案設備、專案成員 | 草稿 |
| 統計分析 | [`dataAnalytics`](./dataAnalytics/overview.md) | 統計、分析、報表 | 草稿 |
| 維護模組 | [`orgMaintenance`](./orgMaintenance/overview.md) | 公司、人員維護 | 草稿 |
| 憑證模組 | [`bindingCredentials`](./bindingCredentials/overview.md) | 公司 Key、憑證 | 草稿 |
| 存取紀錄 | [`accessRecords`](./accessRecords/overview.md) | 登入紀錄、API 請求超限聚合 | 草稿 |
| 資料清洗模組 | [`dataCleanup`](./dataCleanup/overview.md) | 舊 Log、附件、公司 Key 清理 | 草稿 |
| 資安模組 | [`infoSecurity`](./infoSecurity/overview.md) | 第二階段資安功能 | 草稿 |

## 與 `docs/schemas` 的關係

- 一張資料表對應一支 [`docs/schemas/<table>.md`](../schemas/README.md)；檔名使用 DB table 名（`snake_case`）。
- 模組若擁有多張表，在該模組 `data-rules.md` 以清單與相對連結指向各 schema 檔，不得在 `data-rules.md` 重列欄位型別、可空、預設或 DB 約束。
- 欄位型別、可空性、預設值或資料庫約束有異動時，**必須先改**對應的 `docs/schemas/<table>.md`，再改 `apps/server/prisma/models/<table>.prisma`；`data-rules.md` 只調整業務規則。
- 跨表共用規則（基礎四欄、命名寫法 A、Prisma 目錄約定）見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)。
