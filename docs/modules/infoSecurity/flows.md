# infoSecurity — 流程

> 第二階段資安相關流程草案。
>
> **文件狀態：草稿。** 功能未定案前僅保留骨架。

## 適用範圍

infoSecurity 第二階段功能；第一階段可不實作。

## 正常流程（草案）

1. （待確認）使用者觸發需加強驗證的操作。
2. （待確認）系統依政策要求額外驗證或檢查。
3. （待確認）通過後繼續原業務流程；失敗則拒絕並可記 [accessRecords]。

## 例外流程（草案）

| 情境 | 預期處理（待確認） |
| --- | --- |
| 額外驗證失敗 | 拒絕並鎖定／告警？ |
| 政策設定缺失 | 失敗關閉或安全預設 |

## 狀態變化

- 待功能清單確認後再補。

## 跨模組互動

- [lineAuth]：登入與綁定強化。
- [bindingCredentials]：Key 儲存與存取強化。
- [accessRecords]：資安事件紀錄。

## 待確認事項

- 第一階段是否預留擴充點，或第二階段再侵入式修改。

## 關聯文件

- [overview.md]：模組概覽。
- [data-rules.md]：資料規則。
- [permissions.md]：權限。
- [lineAuth]：相關文件。
- [accessRecords]：相關文件。
- [bindingCredentials]：相關文件。

[overview.md]: ./overview.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[lineAuth]: ../lineAuth/overview.md
[accessRecords]: ../accessRecords/overview.md
[bindingCredentials]: ../bindingCredentials/overview.md
