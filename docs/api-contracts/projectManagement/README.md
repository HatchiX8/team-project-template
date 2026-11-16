# projectManagement API 契約

> admin／manager 專案管理頁與回報建單頁選單的 API 文件入口；先閱讀共通規則，再依操作開啟端點契約。
>
> **文件狀態：已核准。** 2026-11-11 依工程師決策新增回報建單頁的兩支選單查詢，同日工程師明確核准。前一版本：已核准。2026-11-06 使用者明確核准 r1 工作包 SHA-256 對應的本輪 DEC-001～011 修訂；既列未決事項維持未決，未驗證實作或測試。

## 適用範圍與閱讀順序

1. [共通規則]：認證、正規化、回應物件、錯誤訊息、交易及畫面恢復。
2. 下表端點：Request、驗證、角色限制、Response 與成功／失敗範例。
3. [資料規則]與[權限]：業務流程與資源可見性依據。

涵蓋 admin／manager 專案管理頁，以及回報建單頁（`reports/new`）使用、開放 user／admin 的兩支選單查詢；不提供硬刪專案或手動維護發號進度的 API。固定候選路徑（含 `report-options`）須先於 `:projectId` 匹配。

## 端點索引

| Method | Path | 契約 |
| --- | --- | --- |
| GET | `/api/projects` | [查詢專案列表][list-projects] |
| GET | `/api/projects/company-options` | [查詢公司候選][list-company-options] |
| GET | `/api/projects/assignable-users` | [查詢可指派人員][list-assignable-users] |
| GET | `/api/projects/report-options` | [查詢建單可選專案][list-report-project-options] |
| GET | `/api/projects/report-options/:projectId/equipments` | [查詢建單可選設備][list-report-equipment-options] |
| GET | `/api/projects/:projectId` | [查詢專案主檔][get-project] |
| GET | `/api/projects/:projectId/members` | [查詢專案成員][list-project-members] |
| GET | `/api/projects/:projectId/equipments` | [查詢專案設備][list-project-equipments] |
| POST | `/api/projects` | [建立專案][create-project] |
| PATCH | `/api/projects/:projectId` | [更新專案主檔][update-project] |
| PATCH | `/api/projects/:projectId/company` | [變更專案公司][change-project-company] |
| PATCH | `/api/projects/:projectId/manager` | [改派專案負責人][change-project-manager] |
| PATCH | `/api/projects/:projectId/status` | [更新專案狀態][update-project-status] |
| POST | `/api/projects/:projectId/members` | [新增專案成員][create-project-member] |
| PATCH | `/api/projects/:projectId/members/:memberId` | [切換成員類型][update-project-member-type] |
| DELETE | `/api/projects/:projectId/members/:memberId` | [解除專案成員][remove-project-member] |
| POST | `/api/projects/:projectId/equipments` | [新增專案設備][create-project-equipment] |
| PATCH | `/api/projects/:projectId/equipments/:equipmentId` | [更新專案設備][update-project-equipment] |
| DELETE | `/api/projects/:projectId/equipments/:equipmentId` | [刪除專案設備][delete-project-equipment] |

## 本輪修訂與審核

本輪已依 DEC-001～011 修訂客戶公司限制、候選資料、三支新增 API 的空資料回應、查詢驗證與授權順序。有效決策、變更對照、交付版本及未決上游依賴見 [審核工作包]；工作包不取代本契約。本輪 14 份修訂文件已由使用者依 r1 指紋明確核准；2026-11-06 使用者另行補核准其餘未修訂的 10 支端點文件，當時本目錄 README、common 與全部 17 支端點文件均已核准。

2026-11-11 依工程師決策新增 [查詢建單可選專案][list-report-project-options]、[查詢建單可選設備][list-report-equipment-options] 兩支端點，並同步修訂本 README 與 [共通規則]；同日工程師明確核准這四份文件；兩支端點尚未實作。其餘 17 支端點文件的核准狀態不變。

## 交付與實作狀態

本次交付為文件整理，沒有恢復已撤回的前後端實作，也未操作資料庫。依本聊天室先前確認，本機公司發號欄位、Prisma 定義與已套用 Migration 保留；這不代表 17 支 API 已實作，也不代表其他環境已完成資料盤點或初始化。

新拆分文件原為草稿，未繼承原集中契約的核准狀態。本目錄文件經使用者分兩次明確核准：先核准 r1 工作包列出的本輪修訂，再補核准其餘 10 支未修訂端點。既列上游衝突、狀態矛盾及待確認事項未因核准而解決。本次未執行正式測試。

## 關聯文件

- [共通規則]：與端點文件合併閱讀的契約內容。
- [資料規則]：專案、成員、設備與發號規則。
- [權限]：角色與資源可見範圍。

[共通規則]: ./common.md
[資料規則]: ../../modules/projectManagement/data-rules.md
[權限]: ../../modules/projectManagement/permissions.md
[list-projects]: ./list-projects.md
[list-company-options]: ./list-company-options.md
[list-assignable-users]: ./list-assignable-users.md
[list-report-project-options]: ./list-report-project-options.md
[list-report-equipment-options]: ./list-report-equipment-options.md
[get-project]: ./get-project.md
[list-project-members]: ./list-project-members.md
[list-project-equipments]: ./list-project-equipments.md
[create-project]: ./create-project.md
[update-project]: ./update-project.md
[change-project-company]: ./change-project-company.md
[change-project-manager]: ./change-project-manager.md
[update-project-status]: ./update-project-status.md
[create-project-member]: ./create-project-member.md
[update-project-member-type]: ./update-project-member-type.md
[remove-project-member]: ./remove-project-member.md
[create-project-equipment]: ./create-project-equipment.md
[update-project-equipment]: ./update-project-equipment.md
[delete-project-equipment]: ./delete-project-equipment.md

[審核工作包]: ./review-handoff.md
