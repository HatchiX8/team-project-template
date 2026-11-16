# infoSecurity（資安模組）

> 說明第二階段資安功能模組的目的、責任與邊界。
>
> **文件狀態：草稿。** 本模組標示為第二階段；細節多數待確認，不得視為已核准需求。

## 適用範圍

- 適用：第二階段資安功能（範圍待工程師定義）。
- 不適用：第一階段既有綁定、基本權限與憑證的既有職責（分屬 [lineAuth]、各業務模組、[bindingCredentials]）；本模組不回溯改寫他模組已核准規則，除非工程師明確指示。

## 目的

在第二階段強化系統資安控制（例如額外驗證、存取加固、敏感操作保護等，項目待確認）。

## 責任

- 收斂第二階段資安需求清單與落地邊界。
- 與既有模組的銜接方式（擴充／包裝／獨立服務）待確認。

## 邊界與不負責事項

- 負責：第二階段資安能力。
- 不負責：第一階段業務功能實作、一般功能 bug 修復、統計報表。

## 主要角色

| 角色 | 與本模組的關係 |
| --- | --- |
| 系統管理員 | 設定資安政策（待確認） |
| 一般使用者 | 可能被要求額外驗證（待確認） |

## 上下游

| 方向 | 模組／系統 | 說明 |
| --- | --- | --- |
| 關聯 | [lineAuth]、[bindingCredentials]、[accessRecords]、[orgMaintenance] | 可能擴充登入、憑證、稽核 |
| 階段 | 第二階段 | 第一階段可不實作本模組 |

## 待確認事項

- 第二階段資安功能的明確清單與優先序。
- 是否包含：MFA、IP 限制、異常登入偵測、欄位加密、滲透測試對應項等。
- 法遵或客戶合約是否有強制要求。

## 關聯文件

- [flows.md]：流程。
- [data-rules.md]：資料規則。
- [permissions.md]：權限。
- [lineAuth]：相關文件。
- [accessRecords]：相關文件。
- [bindingCredentials]：相關文件。
- [orgMaintenance]：相關文件。

[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[lineAuth]: ../lineAuth/overview.md
[accessRecords]: ../accessRecords/overview.md
[bindingCredentials]: ../bindingCredentials/overview.md
[orgMaintenance]: ../orgMaintenance/overview.md
