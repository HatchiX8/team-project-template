# orgMaintenance — 共通 API 約定

> 定義維護契約使用的認證、欄位投影、驗證與錯誤索引；各端點以本檔為共用引用。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策寫入 Key 生成函式 `generateBindingKey()` 的位置與介面，同日工程師重新核准。前一版本：2026-11-05 依帶讀決策修訂；DTO、驗證與錯誤介面已逐題確認，來源見 [入口]；經工程師逐組核准；待確認事項仍未定案，未驗證實作。

## 適用範圍

僅適用本目錄的七項 API。[專案共用規範]的成功／失敗外層、分頁驗證、HTTP 狀態碼、日期格式、Log 與儲存限制直接沿用，不新增欄位錯誤陣列、原始 Zod 錯誤、204 或 409。

## 認證與授權

- 所有端點使用 `Authorization: Bearer <accessJWT>`。操作者識別與角色由 lineAuth middleware 驗證並讀取最新 DB，不接受 body／query 指定操作者、權限或公司範圍。
- 公司 API 只允許 manager、admin，範圍均為全部公司，包括內部、pending、active、disabled 公司。人員 API 只允許 admin，跨公司操作。
- access 無效／過期依共用規範回 401／UNAUTHORIZED；角色不足回 403／FORBIDDEN。有效 access 但使用者停用、未綁定或公司不可登的拒絕須與 401 區分，精確錯誤對應依待合併的登入契約，不以本約定凍結。
- Key 由維護後端直接讀 `companies.binding_key`；manager、admin 的公司列表皆可帶明文，不另呼叫憑證模組。公司建立回應與其餘異動回應均不帶 Key。
- Key 不寫入 Log、localStorage，也不因複製而新增核發或輪替 API。範例中的 Key 為示意值，不代表已決定生成格式。

## 請求與驗證

- Request／Response 欄位使用 camelCase，不直接公開 DB model。只接受各端點列出的 query／body 欄位；未知欄位整筆回 400／INVALID_REQUEST，不忽略。
- 路徑 ID 為合法 UUID 字串；query 文字與 body 文字必須是單一字串，不接受陣列、物件、數字、boolean 或 `null` 代替字串。JSON body 必須為物件，不接受陣列或 `null`。
- 列表只接受列明的 query，不接受 body；異動 API 不接受 query。無 body 的解除綁定端點只接受未提供 body 或空物件。
- 公司／人員姓名與公司顯示名稱 trim 後驗證必填長度；公司 code 先 trim、半形英文字母轉大寫，再驗證。其他 enum、UUID、分頁參數不自動 trim 或強制轉型。
- PATCH 省略欄位表示保留原值，不表示清空；姓名、顯示名稱、角色及狀態不接受 `null`，姓名／顯示名稱不接受 trim 後空字串。解除綁定只走獨立端點，不接受 `companyId: null` 的一般更新。
- DEC-013：PATCH body 至少包含一個允許更新欄位，空物件回 INVALID_REQUEST；可提供多個異動欄位，但同筆人員更新須全成全敗。
- DEC-016：公司名稱、公司顯示名稱與人員姓名 trim 後，統一按 Unicode 碼點（如 `Array.from(value).length`）計數，上限仍為 100／20／100 字；不是 UTF-16 code unit 或可見字元群計數。前後端須使用相同算法，既有 UI 尚須於串接時對齊。
- 相同欄位以最後成功寫入值為準，不接受或回傳版本鎖定參數；不能因此省略交易內業務檢查。只有實際資料異動才更新稽核四欄及觸發相應副作用。

格式、型別、未知／禁止欄位、空值、長度或 enum 驗證失敗都回共用 400／INVALID_REQUEST／「請求資料格式錯誤」；名稱、代碼唯一性與跨表限制使用下方業務錯誤約定。

## 回應 DTO

下列名稱、型別與欄位結構已依 DEC-021 確認；欄位均為必有，只有標記 nullable 者可為 `null`，不是任意 optional。

### CompanySummary

| 欄位 | JSON 型別 | 來源／語意 |
| --- | --- | --- |
| id | string | companies.id；UUID |
| name | string | companies.name；公司名稱 |
| displayName | string | companies.display_name；非人員姓名 |
| code | string | companies.code；非綁定金鑰 |
| status | string | pending、active、disabled |
| isInternal | boolean | 由後端比對集中設定的唯一內部公司 UUID 衍生，不在 DB 儲存 isInternal，也不新增公司類型欄位 |
| activeProjectCount | number | 該公司 `projects.status = active` 的非負整數筆數，不依起訖日期推算 |
| createTime | string | companies.create_time；含時區 ISO 8601 |

CompanyListItem 為 CompanySummary 加 `bindingKey: string | null`，來源為 companies.binding_key。首版建立公司須產生非空值；nullable 對齊 schema，表示 DB 目前無 Key，不是 manager 的權限遮罩，也不代表首版提供撤銷。UI 對空值顯示 `—` 且不提供複製。

### PersonListItem

| 欄位 | JSON 型別 | 來源／語意 |
| --- | --- | --- |
| id | string | users.id；UUID |
| name | string | users.name；原始姓名，不含公司前綴 |
| roleId | string | user、handler、manager、analyst、admin |
| status | string | active、disabled；不使用公司的 pending |
| company | object 或 null | 已綁定為 `{ "id": "公司 UUID", "name": "公司名稱" }`；未綁定為 null。只投影 id、name，不帶公司 Key |
| createTime | string | users.create_time；含時區 ISO 8601 |

staff 列額外必帶 `lastLoginAt: string | null` 及 `isSelf: boolean`；customer 列不帶這兩欄。lastLoginAt 為該人最近成功 login_records.logged_in_at，不用 create_time 或換票時間代替；無成功紀錄為 null。isSelf 由目標 id 與 middleware 的操作者 id 比對。回應不帶 lineUserId、refresh、Token、稽核操作者或完整 company／role model。

### 異動回應

建立公司回 201 與 CompanySummary，沒有 bindingKey。依 DEC-015，其餘異動及狀態重送成功均回 200 與 `data: null`。Web 寫入成功後重取目前列表；重取失敗獨立提示「操作成功，但列表更新失敗」，不再次寫入。寫入失敗保留表單／列表並提示原因。

## 業務錯誤碼

本表的 HTTP、code、message 與各端點觸發條件已依 DEC-022 確認，不代表目前全域錯誤處理已支援。共用 401／403／429 及格式錯誤依共用規範，所有失敗均只回一組 code／message。

| HTTP | error.code | error.message／觸發條件 |
| --- | --- | --- |
| 400 | INVALID_REQUEST | 請求資料格式錯誤；請求驗證失敗 |
| 404 | COMPANY_NOT_FOUND | 找不到公司 |
| 404 | USER_NOT_FOUND | 找不到人員 |
| 400 | COMPANY_NAME_CONFLICT | 公司名稱已存在 |
| 400 | COMPANY_CODE_CONFLICT | 公司代碼已存在 |
| 400 | INTERNAL_COMPANY_DISABLE_FORBIDDEN | 內部公司不可停用 |
| 400 | COMPANY_HAS_ACTIVE_PROJECTS | 公司仍有啟用中的專案，無法停用 |
| 400 | COMPANY_HAS_OPEN_REPORTS | 公司仍有未結回報單，無法停用 |
| 400 | USER_COMPANY_UNBOUND | 人員尚未綁定公司，無法執行此操作；改角色或再次解除綁定 |
| 400 | USER_ROLE_COMPANY_MISMATCH | 角色與所屬公司類型不符 |
| 400 | ROLE_NOT_FOUND | 指定的角色不存在；合法 roleId 尚無對應 roles 列 |
| 400 | LAST_AVAILABLE_ADMIN | 操作後必須保留至少一位可用系統管理員 |
| 400 | USER_IS_PROJECT_MANAGER | 請先完成專案負責人交接 |
| 400 | USER_IS_PROJECT_MEMBER | 請先解除專案成員指派 |
| 400 | USER_HAS_OPEN_REPORT_ASSIGNMENTS | 請先完成未結回報單承接交接 |
| 500 | INTERNAL_SERVER_ERROR | 系統發生錯誤，請稍後再試；含資料異動或 refresh 撤銷無法完成，訊息沿用現有全域處理 |

唯一約束的競爭失敗仍須對應名稱／代碼衝突，不將原始 SQL／Prisma 錯誤回傳前端；生成 Key 的碰撞不能誤報為使用者 code 重複；Key 的生成與重複處理依 [憑證資料規則][binding-key-format]。

## 錯誤順序與副作用

1. lineAuth 認證及角色授權、請求格式驗證、目標存在性與基本資格先行；基本資格包含角色有效、公司類型相容、是否已綁定。精確業務碼見各端點。
2. 人員基本資格通過後，依最後可用 admin → 專案負責人 → 專案成員 → 未結回報單目前承接者的順序，回第一個符合且會阻擋本次異動的原因；不是無條件禁止所有角色更新。
3. 保護檢查與資料寫入在同一交易內。停用、實際改角色或解除公司綁定時，撤銷該人所有有效 refresh（revokedAt 為 null 且 expiresAt 大於當下），與人員更新／清空公司全部成功或全部回滾；撤銷失敗回 500／INTERNAL_SERVER_ERROR；由維護 repository 跨表處理，不呼叫 lineAuth。
4. 交易成功後才取消停用／解除綁定人員的 LINE rich menu 個別連結；外部失敗只記錄 Log，不回滾、不把主操作改報失敗，下次登入依 lineAuth 流程重試。

公司實際停用依 DEC-011，拒絕順序為內部公司保護 → 啟用中專案 → 未結回報單。公司建立同時名稱／代碼重複時依 DEC-009，先回名稱衝突。每次只回第一個適用阻擋原因。

## 關聯文件

- [維護資料規則]：狀態、交接與名詞的業務來源。
- [維護權限]：Key 查看與其他操作範圍。
- [lineAuth 流程]：middleware、refresh 與 rich menu 行為。
- [契約入口待確認事項]：上游設定與核准限制。

[入口]: ./README.md
[專案共用規範]: ../../project/conventions.md
[維護資料規則]: ../../modules/orgMaintenance/data-rules.md
[維護權限]: ../../modules/orgMaintenance/permissions.md
[lineAuth 流程]: ../../modules/lineAuth/flows.md
[契約入口待確認事項]: ./README.md#待確認事項

[binding-key-format]: ../../modules/bindingCredentials/data-rules.md#binding_key-格式與產生方式
