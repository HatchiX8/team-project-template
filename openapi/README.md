# 模組化 OpenAPI 配置

> **文件狀態：草稿。** 2026-11-19 依工程師指定的 .openapi.ts 配置補充使用說明，待核准。

供工程師建立各模組 API 描述、產生單一 OpenAPI 產物。API 行為以核准的 API Contract 為準；本次只拆分描述來源，不修改端點或認證行為。

## 配置與責任

~~~text
apps/server/src/
├─ modules/
│  ├─ orgMaintenance/maintenance.openapi.ts  # 已登錄的人員管理範例
│  └─ module-template/template.openapi.ts    # 可複製範本，不自動發布
├─ shared/
│  ├─ openapi.ts                           # 型別、回應、錯誤、分頁及合併
│  └─ health.openapi.ts                    # 公開健康檢查描述
└─ scripts/generate-openapi.ts             # 明確登錄並彙整
openapi/openapi.yaml                       # 自動產物，不手動維護
~~~

[共用工具] 只處理結構，不替每個 API 預設錯誤或權限。operation 的最後一個參數明確指定 public／bearer；錯誤由端點列出。健康檢查沿用不包 success／data 的原回應。

## 新增模組

1. 複製 [描述範本] 至新模組，以模組前綴命名，修改 name、path、operationId、輸入／輸出 schema、認證與錯誤；範本只示範列表，不是完整 CRUD 契約。
2. 引用本模組既有驗證 schema，DTO 對應型別可用 satisfies 核對。業務及跨欄位限制仍須依 Contract 描述；Zod refine／transform 不保證能完整轉成 JSON Schema。
3. 在 [產生器] import 描述並加入 modules 陣列。採明確登錄，不掃描目錄；複製或建立描述檔不會自動公開到產物，也不會替 Express 掛路由。
4. 從 repository 根目錄執行：

~~~powershell
npm run openapi:generate
~~~

5. 比對 [產物] 與核准 [API Contract]，確認 path、method、認證、欄位與各狀態碼，再交由 Swagger 或其他工具使用。相同 path 可合併不同 method；重複 path+method 或 operationId 會使產生失敗，不會靜默覆寫。

## 維護邊界

- 日常修改 .openapi.ts 與 schema，不同時人工維護一套 YAML。
- 描述檔只含資料與 schema 組合；不匯入 route／controller／service／repository，不讀取憑證、不連線資料庫或外部服務。
- 產生器只維護模組清單及文件層級設定；共用工具不包含模組業務邏輯，模組不能互相引用。
- 本次三個正式端點維持 GET /health、GET /api/users、PATCH /api/users/{userId}；兩個人員端點使用 Bearer。
- 目前輸出使用 JSON 語法（相容 YAML 1.2），副檔名仍為 yaml；未安裝新套件或新增多檔 YAML 流程。
- Swagger UI 尚未掛載，本次不新增展示介面。

## 關聯文件

[人員描述] 提供現有端點的完整範例；[人員 API] 提供正式行為契約；[後端架構] 說明依賴方向。

[共用工具]: ../apps/server/src/shared/openapi.ts
[描述範本]: ../apps/server/src/modules/module-template/template.openapi.ts
[產生器]: ../apps/server/src/scripts/generate-openapi.ts
[產物]: ./openapi.yaml
[API Contract]: ../docs/api-contracts/README.md
[人員描述]: ../apps/server/src/modules/orgMaintenance/maintenance.openapi.ts
[人員 API]: ../docs/api-contracts/orgMaintenance/README.md
[後端架構]: ../apps/server/docs/architecture.md
