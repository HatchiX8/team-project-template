# infoSecurity — 資料規則

> 資安模組的資料規則草案。第二階段功能未定前，不預設新建表。
>
> **文件狀態：草稿。**

## 適用範圍

第二階段資安若需持久化的資料（政策、挑戰、裝置等）語意。

## 相關資料表

| 表 | Schema | 備註 |
| --- | --- | --- |
| （待確認） | 尚未建立 | 依功能清單再補 |

## 驗證與唯一性（草案）

- 待功能確認後補。

## 生命週期與狀態

- 待功能確認後補。

## 跨表一致性

- 不得與既有 [lineAuth]、[bindingCredentials] 資料規則衝突；衝突時回報工程師決策。

## 待確認事項

- 是否需要獨立 schema，或僅擴充現有表。

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：流程。
- [permissions.md]：權限。
- [lineAuth]：相關文件。
- [bindingCredentials]：相關文件。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[permissions.md]: ./permissions.md
[lineAuth]: ../lineAuth/overview.md
[bindingCredentials]: ../bindingCredentials/overview.md
