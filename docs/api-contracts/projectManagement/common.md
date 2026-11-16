# 專案管理 API 共通規則

> 與各端點契約合併閱讀，集中維護認證、輸入正規化、回應物件與錯誤訊息。
>
> **文件狀態：已核准。** 2026-11-11 依工程師決策加入回報建單頁的兩支選單查詢（適用角色、物件型別與不分頁規則），同日工程師明確核准。前一版本：已核准。

## 適用範圍

admin／manager 的專案管理 API，以及供回報建單頁使用、開放 user／admin 的兩支選單查詢（[查詢建單可選專案][list-report-project-options]、[查詢建單可選設備][list-report-equipment-options]）。不提供硬刪專案端點。

## 共通約定


路徑前綴 `P = /api/projects`。GET／DELETE 無 body；異動 API 無 query；POST／PATCH body 為 JSON 物件，拒絕未知欄位。UUID 不 trim；成員列及設備列 ID 為正整數。固定候選路徑須先於 `:projectId` 匹配。無硬刪專案端點。回應包裝、共用錯誤與分頁見 [共用規範]。認證與最新 DB 授權須先於業務操作；admin 可操作全系統，manager 僅可操作 `managerUserId` 為自己的專案；他案回 `PROJECT_NOT_FOUND`。公司變更僅 admin，manager 使用公司列表篩選亦回 403。公司及人員候選可由任一 admin／manager 查詢，不擴大專案可見範圍。公司候選只回客戶公司，包含 active／pending／disabled，不回內部公司。專案只能屬於客戶公司，所有角色均不得建立或實際變更至內部公司。

建單選單（`P/report-options` 開頭的兩支端點）只開放 user／admin：通過認證與最新帳號狀態檢查後先檢查角色，其他角色（含 manager）回 403／`FORBIDDEN`，不查專案。客戶只看自己公司 `active` 專案；admin 沿用全系統查看，包含 `disabled` 專案。詳細可見範圍見各端點文件。

列表 query 僅允許 keyword、companyId、page、pageSize；可指派人員 query 僅允許 type；未知 query 欄位回 400／INVALID_REQUEST。

所有列明欄位必有，僅 `endDate`、`description` 可為 null。查詢回 200，新增回 201、`data: null`（建立專案、新增成員、新增設備），更新及刪除回 200、`data: null`。成員、設備、候選及建單選單不分頁，無資料為 `[]`。數量、引用與未結單號僅供提示，寫入時重驗。

| 物件 | 欄位及型別 |
| --- | --- |
| ProjectCommon | `id`、`code`、`name`、`companyId`、`companyName`、`companyStatus`、`managerUserId`、`managerName`、`status`：string；ID 為 UUID，status 為 `active`／`disabled`，companyStatus 為 `active`／`pending`／`disabled` |
| ProjectListItem | ProjectCommon 加 `memberCount`：非負整數 |
| ProjectDetail | ProjectCommon 加 `startDate`：日期字串、`endDate`：日期字串或 null、`description`：string 或 null、`reportCount`：非負整數 |
| Member | `memberId`：正整數、`userId`：UUID、`name`：string、`type`：`dispatcher`／`handler`／`backup`、`unresolvedReportCodes`：string 陣列 |
| Equipment | `id`：正整數、`code`、`name`：string、`type`：`hardware`／`software`、`referenced`：boolean |
| UserOption | `id`：UUID、`name`、`roleId`：string |
| CompanyOption | `id`：UUID、`name`、`status`：string（active／pending／disabled） |
| ReportProjectOption | `id`：UUID、`code`、`name`、`companyName`：string、`status`：`active`／`disabled`（客戶一律為 `active`） |
| ReportEquipmentOption | `id`：正整數（建單時的 `equipmentId`）、`code`、`name`：string、`type`：`hardware`／`software` |

專案及設備名稱先 trim，最多 100 個 Unicode 碼點；設備代碼先 trim、最多 50 個碼點，半形英文轉大寫，其他字元原樣比對，同案唯一、跨案可重複，不依賴 DB 預設定序。必填文字不得為空。描述 trim 後空值轉 null，最多 65,535 UTF-8 bytes。日期為有效 `YYYY-MM-DD`，結束不得早於開始；`endDate` 空字串拒絕，null 清空，省略保留。主檔／設備 PATCH 至少一個允許欄位；正規化後同值成功但不更新資料或最後更新人／時間。詳細規則見 [資料規則]。

## 認證與授權

- 使用 `Authorization: Bearer <accessToken>`；檢查簽章、效期與 access 類型，再依最新 DB 使用者、角色與所屬公司狀態授權，不只相信 JWT 舊角色。
- 缺少、無效或過期的 access，以及 access 有效但查無帳號，皆沿用 401／`UNAUTHORIZED` 與既有換票流程。帳號停用、未綁公司或所屬公司不可登入時，沿用 [受保護 API 權限] 定義的 403，前端不得自動換票。
- 登入、refresh 與使用者回應引用 [登入 API]、[換票 API]，本次不重新定義其契約。其他帳號拒絕直接引用 [受保護 API 權限]，不另新增本模組專用碼或重建先前已移除的待確認事項。
- 公共能力遵守 [後端架構]，專案模組不得直接 import lineAuth 內部 service／repository／token。

## 發號與交易

進度使用既有公司表 `last_project_sequence`／`lastProjectSequence`，不新增發號表、不提供 API 手動修改，也不加入公司候選回應。代碼格式為公司代碼加連字號及各公司獨立流水號，從 001 起、至少三位，超過 999 自然增位；不因日期、停用重置，成功使用的號碼不回收。

建立或實際變更公司時，同一交易內檢查最新限制、原子遞增目標公司進度、產生代碼及寫入專案，並依公司稽核規範更新 updateId／updateTime；失敗全部回滾。移出公司的進度不減；同公司同值不取號、不改稽核。欄位與逐環境初始化要求見 [公司 schema]，歷史資料不足不得歸零或只採目前專案的最大流水號。

## 錯誤碼與預設訊息


格式、未知欄位、認證、越權、限流及系統錯誤依 [共用規範]。業務限制回 400：

| code | 預設 message |
| --- | --- |
| PROJECT_COMPANY_NOT_ELIGIBLE | 指定公司不符合專案所屬公司資格 |
| PROJECT_COMPANY_INACTIVE | 指定公司未啟用，無法執行此操作 |
| PROJECT_MANAGER_NOT_ELIGIBLE | 指定人員不符合專案負責人資格 |
| PROJECT_DISABLED | 專案已停用，無法新增設備或成員 |
| PROJECT_HAS_REPORTS | 專案已有回報單，無法變更公司 |
| EQUIPMENT_CODE_CONFLICT | 同一專案的設備代碼已存在 |
| EQUIPMENT_IN_USE | 設備已被回報單引用，無法刪除 |
| PROJECT_MEMBER_NOT_ELIGIBLE | 指定人員不符合專案成員資格 |
| PROJECT_MEMBER_ALREADY_EXISTS | 該人員已是此專案成員 |
| PROJECT_MEMBER_HAS_OPEN_REPORTS | 請先改派該成員承接的未結回報單 |

### 共用與資源錯誤

| HTTP | code | 預設 message |
| --- | --- | --- |
| 400 | INVALID_REQUEST | 請求資料格式錯誤 |
| 401 | UNAUTHORIZED | 請先登入或重新登入 |
| 403 | FORBIDDEN | 您沒有執行此操作的權限 |
| 403 | ACCOUNT_DISABLED | 帳號已停用，請聯絡系統管理員 |
| 403 | COMPANY_INACTIVE | 所屬公司目前無法使用，請聯絡系統管理員 |
| 404 | PROJECT_NOT_FOUND | 找不到專案 |
| 404 | COMPANY_NOT_FOUND | 找不到公司 |
| 404 | USER_NOT_FOUND | 找不到人員 |
| 404 | PROJECT_MEMBER_NOT_FOUND | 找不到專案成員 |
| 404 | PROJECT_EQUIPMENT_NOT_FOUND | 找不到專案設備 |
| 429 | TOO_MANY_REQUESTS | 請求過於頻繁，請稍後再試 |
| 500 | INTERNAL_SERVER_ERROR | 系統發生錯誤，請稍後再試 |

manager 建案指定他人為負責人、帶 companyId 篩選，均回 403／FORBIDDEN。建立或實際變更公司時，目標為內部公司回 400／PROJECT_COMPANY_NOT_ELIGIBLE；目標公司非 active 仍使用 PROJECT_COMPANY_INACTIVE。變更公司端點通過認證與最新帳號狀態檢查後先檢查角色，非 admin 回 403／FORBIDDEN，不查專案；admin 才檢查資源。未授權的其他角色亦依共用越權拒絕。各端點適用的業務錯誤見各自文件；通過基本檢查後，多重阻擋先處理狀態不符，再處理重複／引用。

## 可見性、並行與畫面恢復

不存在或不可見依資源回 404：`PROJECT_NOT_FOUND`、`COMPANY_NOT_FOUND`、`USER_NOT_FOUND`、`PROJECT_MEMBER_NOT_FOUND`、`PROJECT_EQUIPMENT_NOT_FOUND`；manager 他案統一 `PROJECT_NOT_FOUND`，舊成員 ID 或不屬指定專案的子資源亦失敗。多重阻擋先回狀態不符，再處理重複／引用；僅實際變更才適用的限制不套用同值操作。最後成功寫入為準，不增加版本參數；交易內重新檢查授權、唯一性及引用限制。並行新增設備仍須確保唯一。

新增專案不做請求去重，結果不明先查列表，不自動重送。前端只傳異動欄位；寫入失敗保留輸入；成功後重查受影響區塊，重查失敗明確提示寫入成功且只重試讀取，資料未就緒的區塊暫停操作。manager 移交成功直接回列表。主檔、成員、設備獨立載入，失敗不可假裝空清單。

成員依 dispatcher → handler → backup，再依 name、memberId 排序；設備依 code、id；公司與人員候選依 name、id。未結單號指該使用者目前承接的 processing，或 completed 且 completeTime 起 24 小時內、rejectQuota > 0 的本案回報單；不由成員類型推測承接關係。所有提示仍須寫入重驗。

所有專案管理操作不發送 LINE 通知。名稱、描述、日期的畫面輸入映射：null 顯示空白，清空 endDate 送 null；驗證須符合碼點與實際儲存 bytes 規則，不以 UTF-16 原生長度代替。

## 關聯文件

- [入口]：17 支端點索引。
- [共用規範]：HTTP 包裝、驗證、分頁與日期。
- [資料規則]、[權限]：模組業務依據。
- [公司 schema]、[設備 schema]：欄位與發號進度。
- [lineAuth 流程]、[受保護 API 權限]：認證上游。
- [登入 API]、[換票 API]：既有登入／換票契約。
- [後端架構]：公共能力落點。

[入口]: ./README.md
[共用規範]: ../../project/conventions.md
[資料規則]: ../../modules/projectManagement/data-rules.md
[權限]: ../../modules/projectManagement/permissions.md
[公司 schema]: ../../schemas/companies.md#專案發號進度
[設備 schema]: ../../schemas/project_equipments.md
[lineAuth 流程]: ../../modules/lineAuth/flows.md
[受保護 API 權限]: ../../modules/lineAuth/permissions.md#受保護-apimiddleware
[登入 API]: ../lineAuth/login.md
[換票 API]: ../lineAuth/refresh.md
[後端架構]: ../../../apps/server/docs/architecture.md
[list-report-project-options]: ./list-report-project-options.md
[list-report-equipment-options]: ./list-report-equipment-options.md
