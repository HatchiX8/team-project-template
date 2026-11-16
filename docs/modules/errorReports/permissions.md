# errorReports — 權限

> 回報單、附件與轉原廠工單的權限、可見範圍與拒絕情境。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策區分沒有回報單查看權限的角色（`analyst`）與不在可見範圍內的拒絕方式，同日工程師核准。先前版本：2026-11-05 依工程師決策新增專案負責人權限、資料可見範圍與派工說明，同日工程師核准。

## 適用範圍

errorReports 模組對回報單／附件／轉原廠工單的操作授權與可見範圍。  
專案上「接單人／處理人員／備用人員」的指派屬 [projectManagement]（`project_members.type`：`dispatcher`／`handler`／`backup`）；本模組只描述在已指派前提下，這些角色與「目前承接者」對回報單／附件／轉原廠可做什麼。

本模組所稱系統管理者為系統層級管理者（非專案成員）。  
備用人員與處理人員在本模組權限相同（工程師確認）；兩者皆不可自行受理。

名詞區分見 [flows.md]「名詞說明」。

## 角色權限

正式方案（工程師確認）。

- 「專案接單人」：該專案 `project_members.type = dispatcher`。
- 「處理／備用」：該專案 `handler`／`backup`，且**尚未**成為該單目前承接者。
- 「目前承接者」：該回報單 `accepter_id` 對應使用者（受理後方有值；可能是專案接單人或被派工的處理／備用）。
- 「專案負責人」：該專案 `projects.manager_user_id` 對應使用者（指派與改派屬 [projectManagement][projectManagement-permissions]）。

各角色只能對[資料可見範圍](#資料可見範圍)內的回報單執行下表操作。

| 操作 | 客戶 | 專案接單人 | 處理／備用（非目前承接者） | 目前承接者 | 專案負責人 | 系統管理者 |
| --- | --- | --- | --- | --- | --- | --- |
| 建立回報單 | 可 | 否 | 否 | — | 否 | 可 |
| 查看回報單 | 可 | 可 | 可 | 可 | 可（唯讀） | 可 |
| 受理（寫入 `accepter_id`，`pending`→`processing`） | 否 | 可 | 否 | — | 否 | 否 |
| 派工／改派 `accepter_id`，含填寫派工說明 `dispatch_desc`（目標須為該專案處理／備用；僅 `processing` 起） | 否 | 可 | 否 | 否 | 否 | 可 |
| 更新回報單（含狀態、處理內容；設為 `completed` 時寫入 `complete_time`） | 否（駁回除外） | 否（除非同時為目前承接者） | 否 | 可 | 否 | 可 |
| 設定／變更 `is_tracked`（繼續追蹤轉原廠；僅母單已為 `completed`；與建工單無關） | 否 | 否（除非同時為目前承接者） | 否 | 可 | 否 | 可 |
| 客戶駁回（`completed`→`processing`；須 `reject_quota > 0`、非空 `reject_reason`，且自 `complete_time` 起 24 小時內；`reject_quota` −1；清空 `complete_time`；維持 `accepter_id`） | 可 | 否 | 否 | 否 | 否 | 否 |
| 寫入／更新 `internal_reply` | 否 | 否（除非同時為目前承接者） | 否 | 可 | 否 | 可 |
| 上傳附件 | 可 | 否 | 否 | 否 | 否 | 可 |
| 下載附件 | 可 | 可 | 可 | 可 | 可 | 可 |
| 建立／修改／刪除轉原廠工單（含手動填寫／清空 `complete_time`） | 否 | 否（除非同時為目前承接者） | 否 | 可 | 否 | 可 |
| 刪除回報單 | 否 | 否 | 否 | 否 | 否 | 否 |

說明：

- 專案負責人只能查看回報單與下載附件，不能受理、派工或處理。
- 專案負責人不會是專案接單人、處理／備用，也不會成為目前承接者：負責人必須是 `manager` 角色，專案成員只能是 `handler` 或 `admin` 角色（見 [projectManagement 資料規則][projectManagement-data-rules]），每位使用者只有一個角色。受理與派工的對象都限專案成員，所以負責人也不會被寫入 `accepter_id`。
- 系統管理者不可受理，除非其本身亦為該專案接單人（`dispatcher`）。
- 專案接單人受理後、尚未派工前：`accepter_id` 為自己，同時具備目前承接者權限，可持續自行處理。
- 專案接單人派工後：成員 type 不變；仍可查看與再次改派，但若不再是 `accepter_id`，不可再以目前承接者身分更新回報單／轉廠單／`internal_reply`。
- 處理／備用被派工後成為目前承接者，不須再次確認接單。
- `is_tracked` 不得併入一般「更新回報單」而在 `pending`／`processing` 改寫（條件見上表）。
- 建立轉原廠須母單 `completed`（見 [data-rules.md]）；不依 `is_tracked` 決定可否建單。
- 客戶駁回時限與欄位見 [flows.md]、[data-rules.md]；附件限制見 [data-rules.md]。
- 第一版不提供刪除回報單；日後若開放，隨單刪規則見 [data-rules.md]。

## 資料可見範圍

使用者能看到哪些回報單，依回報單所屬專案（`project_reports.project_id`）與使用者當下的身分判斷。

| 身分 | 可見的回報單 |
| --- | --- |
| 客戶 | 所屬專案的公司（`projects.company_id`）與自己 `users.company_id` 相同的回報單，即自己公司的全部回報單 |
| 專案接單人、處理／備用 | 自己為成員（`project_members`）的專案下的全部回報單 |
| 目前承接者 | `accepter_id` 為自己的回報單 |
| 專案負責人 | 自己擔任 `manager_user_id` 的專案下的全部回報單（唯讀） |
| 系統管理者 | 全部回報單 |
| 其他人員 | 看不到任何回報單；例如在該案沒有成員身分的 `handler`，或不是該案負責人的 `manager` |

- 沒有回報單查看權限的角色（目前為 `analyst`）不套用上表：所有回報單操作一律以「沒有權限」拒絕，而不是視同回報單不存在。API 的檢查順序見 [errorReports API Contract][api-visibility]。
- 同一使用者具多種身分時，可見範圍取各身分的聯集。
- 可見範圍依資料庫當下的身分即時判斷。移出專案成員或改派專案負責人後，該使用者立即看不到對應專案的回報單；曾承接或曾為成員不保留查看權。
- 客戶的 `users.company_id` 為 `NULL`（須重新綁定，見 [lineAuth 資料規則][lineAuth-data-rules]）時，看不到任何回報單，包含自己提出的；重新綁定回原公司後恢復。
- 附件、操作紀錄與轉原廠工單依所屬回報單的可見範圍；看不到回報單時，也不得查看或下載其附件與相關資料。
- 不在可見範圍內的回報單一律視同不存在，回應不透露該單是否存在；這同時適用於查看與其他操作。
- 客戶列表「我提出的／公司全部」的切換只是篩選條件，不改變可見範圍；介面見 [list-error-reports]。

## 操作限制與拒絕情境

依上方角色權限與資料可見範圍整理。

| 情境 | 預期結果 |
| --- | --- |
| 沒有回報單查看權限的角色（`analyst`）查看或操作任何回報單 | 拒絕；回應為沒有權限 |
| 查看或操作不在可見範圍內的回報單（含附件、轉原廠工單） | 拒絕；視同該單不存在 |
| 專案負責人嘗試受理、派工、更新回報單或轉原廠工單 | 拒絕 |
| 客戶嘗試更新狀態／處理（非駁回） | 拒絕 |
| 客戶對 `completed` 單據駁回（條件齊備） | 允許 → `processing`；`reject_quota` −1；維持 `accepter_id` |
| 客戶駁回但 `reject_quota` 為 `0`、未填 `reject_reason`、或逾 24 小時 | 拒絕 |
| 處理／備用（非該單目前承接者）嘗試更新回報單或轉廠單 | 拒絕 |
| 處理／備用嘗試自行受理 | 拒絕 |
| 非專案接單人且非系統管理者嘗試派工／改派 | 拒絕 |
| 派工／改派目標非該專案處理／備用 | 拒絕 |
| 於非 `completed` 狀態設定 `is_tracked` | 拒絕 |
| 處理人員嘗試建立回報單或上傳附件 | 拒絕 |
| 非專案接單人嘗試受理 | 拒絕 |
| 非 `completed` 仍建轉原廠 | 拒絕 |
| 嘗試刪除回報單 | 拒絕（第一版不提供） |
| 無權限下載附件 | 拒絕 |
| 設備不屬於所選專案仍嘗試建立 | 拒絕（見 [data-rules.md]／[flows.md]） |
| 專案為 `disabled` 仍嘗試建立回報 | 拒絕（見 [data-rules.md]／[flows.md]） |

## 關聯文件

- [overview.md]：模組概覽。
- [flows.md]：流程與通知。
- [data-rules.md]：資料規則。
- [projectManagement]：專案與成員。
- [projectManagement 權限][projectManagement-permissions]：專案負責人與成員指派。
- [projectManagement 資料規則][projectManagement-data-rules]：負責人與成員的角色條件。
- [lineAuth 資料規則][lineAuth-data-rules]：公司綁定與重新綁定。
- [list-error-reports]：回報單列表 API。

[overview.md]: ./overview.md
[flows.md]: ./flows.md
[data-rules.md]: ./data-rules.md
[projectManagement]: ../projectManagement/overview.md
[projectManagement-permissions]: ../projectManagement/permissions.md
[projectManagement-data-rules]: ../projectManagement/data-rules.md
[lineAuth-data-rules]: ../lineAuth/data-rules.md
[list-error-reports]: ../../api-contracts/errorReports/list-error-reports.md
[api-visibility]: ../../api-contracts/errorReports/README.md#資料可見範圍
