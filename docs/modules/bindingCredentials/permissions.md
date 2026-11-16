# bindingCredentials — 權限

> 定義誰可以查看 `binding_key`，以及第二階段手動操作的權限。
>
> **文件狀態：已核准。** 2026-11-06 工程師核准依 DEC-003、DEC-004-1 修訂的版本：專案負責人與系統管理員都可查看／複製 `binding_key`，查詢由維護列表後端直接讀 DB。前一版本：依 2026-10-21 bindingCredentials 核對決策：系統管理員可在 Web 介面查看明文；角色欄位改為專案五個角色。2026-11-04 工程師核准。

## 適用範圍

本文件只涵蓋管理端操作權限與 Web 介面內的可見性。

使用者輸入憑證完成綁定的允許與拒絕，見 [lineAuth 權限][lineAuth-permissions]。建立公司的權限見 [orgMaintenance 權限][orgMaintenance-permissions]；建立時自動產生的 Key 不在建立回應中顯示。第二階段排程輪替屬背景工作，不適用本檔角色表；步驟見 [flows.md — 第二階段][flows-phase2]。

## 管理操作角色

第一階段（第一版）的手動能力只有「查看／複製 `binding_key`」，專案負責人與系統管理員都可執行，可查看任一公司，不分公司狀態。維護頁的列表 API 直接讀取資料庫提供此資料；本文件定義 Key 查看政策，不要求跨模組呼叫。

客戶、一般人員、分析人員不得查看管理端 Key。專案負責人常與客戶溝通，可由維護列表取得 Key 交付綁定；建立公司的回應仍不帶 Key。放寬查看不擴增人員維護或第二階段核發、輪替、撤銷與中繼資料權限。

## 角色與操作

角色對應見 [project/overview.md][project-overview-roles]。

| 操作 | 客戶 | 一般人員 | 專案負責人 | 分析人員 | 系統管理員 |
| --- | --- | --- | --- | --- | --- |
| 查看／複製 `binding_key` 明文 | 否 | 否 | 可 | 否 | 可 |
| 手動核發 `binding_key`（第二階段） | 否 | 否 | 否 | 否 | 可 |
| 手動輪替 `binding_key`（第二階段） | 否 | 否 | 否 | 否 | 可 |
| 撤銷 `binding_key`（第二階段） | 否 | 否 | 否 | 否 | 可 |
| 查看中繼資料（第二階段） | 否 | 否 | 否 | 否 | 可 |

## 資料可見範圍

### 明文憑證

- `binding_key` 在資料庫以明文存放，供綁定等值比對使用。
- 專案負責人、系統管理員可在維護頁查看／複製明文，用於交給公司的客戶或內部人員綁定；pending、active、disabled 公司均適用。
- 查詢由維護模組後端直接讀 companies.binding_key，契約見 [維護公司列表](../../api-contracts/orgMaintenance/list-companies.md)；前端不直接連 DB，也不另串接憑證查看 API。
- 建立公司的回應不帶明文，不論由誰建立。

### 中繼資料（第二階段）

- 非明文管理資訊（例如是否已核發；實際欄位第二階段再定義）。第一版不提供。

## 操作限制與拒絕情境

| 情境 | 預期結果 |
| --- | --- |
| 非 manager、admin 嘗試由管理端查看 `binding_key` | 拒絕 |
| 維護列表沒有符合條件的公司 | 回空列表，依維護列表契約，不建立虛構公司或 Key |
| 查看 pending 或 disabled 公司的 `binding_key` | 允許（manager、admin） |
| 第二階段：非系統管理員嘗試手動核發、輪替、撤銷或查看中繼資料 | 拒絕 |
| 第二階段：手動操作時目標公司不存在或非 `active` | 拒絕 |
| 使用者以錯誤憑證嘗試綁定 | 由 [lineAuth] 拒絕 |

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：流程。
- [flows.md — 第二階段][flows-phase2]：第二階段操作步驟。
- [data-rules.md]：資料規則。
- [project/overview.md][project-overview-roles]：系統角色。
- [orgMaintenance 權限][orgMaintenance-permissions]：建立公司權限。
- [lineAuth]：綁定驗證。
- [lineAuth 權限][lineAuth-permissions]：綁定允許與拒絕。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[flows-phase2]: ./flows.md#第二階段
[data-rules.md]: ./data-rules.md
[project-overview-roles]: ../../project/overview.md
[orgMaintenance-permissions]: ../orgMaintenance/permissions.md
[lineAuth]: ../lineAuth/overview.md
[lineAuth-permissions]: ../lineAuth/permissions.md
