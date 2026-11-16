# projectManagement（專案管理）

> 說明專案、專案設備與專案成員模組的目的、責任與邊界。
>
> **文件狀態：已核准。** 2026-11-11 依工程師決策更新 API 契約涵蓋範圍，納入回報建單頁的兩支選單查詢，同日工程師明確核准。前一版本：已核准。2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。

## 適用範圍

- 適用：專案、專案設備，以及專案相關人員指派（接單／處理／備用人員）。
- 不適用：回報單處理細節（見 [errorReports]）、公司主檔維護（見 [orgMaintenance]）。

## 目的

所有售後服務專案僅屬於客戶公司；內部公司不建立售服專案，亦不可作為變更公司目標。客戶驗收完畢後，由內部專案管理員建立該客戶的售後服務專案，維護設備資料並指派接單／處理／備用人員，作為回報與後續作業的組織單位。

Web 以 `company_id` 對應客戶公司；公司綁定憑證是另一個欄位，不是 `company_id`。欄位語意見 [data-rules.md]。

API 契約涵蓋 admin／manager 專案管理頁，以及回報建單頁的兩支選單查詢（可選專案、可選設備，開放客戶與系統管理員）。契約見 [專案管理 API]。

## 責任

- 專案建立、啟停（`active`／`disabled`）、時程與負責人（見 [data-rules.md]、[flows.md]）。只有所屬公司為 `active` 時，才能新建或啟用專案。
- 專案設備清單（新增、修改、刪除）與固定歸屬（一設備列僅屬原專案，不可移轉；已被回報單引用的設備不可刪除）。
- 專案成員（dispatcher／handler／backup）指派語意；成員只能是 `handler` 或 `admin` 角色的有效使用者；各類型人數不設上限，可不指派，同一人不可兼任其他成員 type，與負責人欄位可分離（見 [data-rules.md]）。
- 可指派人員查詢：供系統管理員與 manager 挑選成員候選與負責人候選（見 [flows.md]）。
- 客戶建立回報單時可選的專案與設備清單（自己公司的 `active` 專案；見 [permissions.md]）。
- 第一版不提供硬刪專案；本模組不發送 LINE 通知（回報通知見 [errorReports]）。

## 邊界與不負責事項

- 負責：專案、設備、專案成員資料與相關維護流程。
- 不負責：回報單狀態機、附件、統計報表、LINE 身分驗證與綁定、公司 Key／憑證、公司與人員主檔維護；轉負責人專用移交表（後續另案，見下方說明）。

### 後續另案（非第一版）

| 項目 | 第一版作法 | 後續另案範圍 | 狀態 |
| --- | --- | --- | --- |
| 轉負責人移交紀錄 | 直接更新 `manager_user_id` | 另建移交紀錄表與正式移交流程（表名／欄位另訂；不在本版寫 schema） | 已記待辦；尚未開案 |

本版不實作移交表；開案時另指定 Documenter／Developer 範圍。

## 主要角色

| 角色 | 與本模組的關係 |
| --- | --- |
| 系統管理員（`admin`） | 全權維護客戶公司的專案／設備／成員（跨客戶公司）；亦不得把專案建在或改到內部公司 |
| 內部專案管理員（`role_id = 'manager'`） | 所有 manager 均可替 `active` 客戶公司建立專案，不受帳號所屬公司限制，也不須先負責既有專案；建立時負責人必須為自己 |
| 專案負責人（`manager_user_id`） | 可維護自己負責專案的主檔（含啟停、改派負責人）、設備與成員；不可改 `company_id` |
| 接單人（`dispatcher`） | 由專案負責人依成員維護權限指派；僅具成員身分時不可進入專案管理頁面，無專案查看或維護權。回報受理與派工見 [errorReports]；本模組交接摘要見 [flows.md] |
| 處理／備用人員 | 由本模組指派；僅具成員身分時不可進入專案管理頁面，無專案查看或維護權；回報處理見 [errorReports] |
| 客戶（`user`） | 只能查看自己公司 `active` 專案的名稱與設備，供建立回報單選擇；不能查看成員、負責人或維護任何資料 |

細部矩陣見 [permissions.md]。

接單人的專案成員類型與回報單目前承接者（`accepter_id`）是不同概念；接單人可自行承接處理，派工也不改變其專案成員 type。回報狀態機、權限矩陣與 LINE 通知對象以 [errorReports] 為準；派工之 Web 小鈴鐺仍待通知模組串接。

## 上下游

| 方向 | 模組／系統 | 說明 |
| --- | --- | --- |
| 上游 | [lineAuth]、[orgMaintenance] | 使用者與公司須已存在；公司須為 `active` 才能新建或啟用專案；停用人員、改角色、停用公司的前提見 orgMaintenance |
| 下游 | [errorReports]、[dataAnalytics] | 回報與統計依專案組織；專案 `disabled` 時禁止新建回報；客戶建單的可選專案與設備由本模組提供 |
| 關聯 | LINE 通知 | 新增設備、指派成員及專案啟停均不發送通知，不限第一版；回報通知見 [errorReports] |

## 關聯文件

- [flows.md]：流程與狀態轉換。
- [data-rules.md]：資料規則。
- [permissions.md]：權限與可見範圍。
- [`projects` schema][projects-schema]：專案資料表（`status`：`active`／`disabled`；`code` UNIQUE）。
- [`project_equipments` schema][project_equipments-schema]：設備資料表。
- [`project_members` schema][project_members-schema]：成員資料表（`(project_id, user_id)` UNIQUE）。
- [errorReports]：回報單。
- [orgMaintenance]：公司／人員。
- [lineAuth]：LINE 身分驗證（登入與綁定）。
- [dataAnalytics]：統計。

[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[projects-schema]: ../../schemas/projects.md
[project_equipments-schema]: ../../schemas/project_equipments.md
[project_members-schema]: ../../schemas/project_members.md
[errorReports]: ../errorReports/overview.md
[orgMaintenance]: ../orgMaintenance/overview.md
[lineAuth]: ../lineAuth/overview.md
[dataAnalytics]: ../dataAnalytics/overview.md

[專案管理 API]: ../../api-contracts/projectManagement/README.md
