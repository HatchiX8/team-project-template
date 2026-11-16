# dataCleanup — 權限

> 資料清洗觸發與設定的權限草案。
>
> **文件狀態：草稿。**

## 適用範圍

誰可查看清理設定／結果、調整執行相關設定、手動觸發清理。

保留天數、額外可刪條件與執行的歸屬見 [overview.md]「責任歸屬」。不適用對象見 [overview.md]。

排程執行環境（background jobs）的部署權限屬維運，非本檔應用角色矩陣。

## 角色權限

| 操作 | 一般人員 | 系統管理員 |
| --- | --- | --- |
| 查看清理設定／結果 | 否 | 可 |
| 修改保留天數（含稽核 Log／附件） | 否 | 可 |
| 修改批次大小 | 否 | 可 |
| 手動觸發清理 | 否 | 可 |

已定規則：

- 手動觸發清理：系統管理員可；不受維護窗口限制（排程仍限窗口，見 [flows.md]）。
- 修改保留天數：系統管理員可改稽核 Log／附件的執行時保留天數。變更前必須先完成 [ADR-0002]（或後繼 ADR）的修訂或取代；ADR 就緒後，執行時天數才得生效。不得長期讓執行值與 ADR 不一致。
- 修改批次大小：系統管理員可改每批處理筆數上限（預設見 [flows.md]）；不要求同步 ADR。
- 查看清理設定／結果：系統管理員可查看現行設定與執行結果摘要（或 Log 入口）；一般人員不可。

## 設定存放

執行時保留天數、批次大小等清理相關參數存放於設定檔或環境變數（非僅程式常數、第一版不強制 DB 設定表）；應用層調整權限見上方角色矩陣。

## 資料可見範圍

- 系統管理員可見清理設定與執行結果彙總。
- 執行期 Log／結果展示禁止包含被刪資料內容本體（見 [data-rules.md]「執行結果紀錄」）。

## 操作限制與拒絕情境

| 情境 | 預期結果 |
| --- | --- |
| 非管理員手動觸發清理，或改保留天數／批次大小 | 拒絕 |
| 非管理員查看清理設定／結果 | 拒絕 |
| 自動排程於維護窗口外執行 | 不執行（見 [flows.md]） |
| 一般人員要求變更「可刪」業務定義 | 拒絕（應改擁有模組／產品規則或 ADR，非本模組權限） |
| 管理員欲改執行時天數但 ADR 尚未同步完成 | 拒絕生效；須先完成 ADR 後再生效 |

## 關聯文件

- [overview.md]：模組概覽與責任歸屬。
- [flows.md]：執行流程與維護窗口。
- [data-rules.md]：資料規則與執行結果紀錄。
- [ADR-0002]：稽核 Log 與附件保留天數正式來源。
- [accessRecords]：稽核紀錄擁有模組。
- [bindingCredentials]：憑證模組（否定邊界見 overview）。
- [errorReports]：回報與附件擁有模組。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[ADR-0002]: ../../decisions/ADR-0002-audit-log-attachment-retention.md
[accessRecords]: ../accessRecords/overview.md
[bindingCredentials]: ../bindingCredentials/overview.md
[errorReports]: ../errorReports/overview.md
