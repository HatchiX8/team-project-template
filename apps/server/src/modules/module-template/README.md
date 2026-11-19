# 後端模組範例

**文件狀態：草稿。** 依本輪已確認的後端清洗決策更新，待核准；既有未決事項維持未決。

提供 route → controller → service → repository 與 types 的最小 CRUD 分層，供新模組複製後改名。檔案使用 template.*，本範例未登錄於 modules/index.ts，也未掛入 app.ts；所有環境預設均不提供 /api/templates。

## 使用方式與邊界

1. 複製本目錄，依功能修改名稱與 import 路徑。
2. 依新模組的契約補齊輸入驗證、權限、業務與資料存取。Repository 現在使用程序記憶體，重啟會清空、不跨實例共用，不能當成正式資料庫；既有 CRUD 只作分層示例，不表示已滿足正式功能的驗證、識別碼或並行要求。
3. 確認需要掛載後才在 modules/index.ts 轉 export，並於 app.ts 明確指定路徑與 middleware。完整示意見 [模組規範]；範例不可直接作為匿名公開的正式業務 API。
4. template.openapi.ts 只示範列表描述，未登錄正式產物。新增 API 時依 [OpenAPI 說明] 完成對應契約描述，再由產生器明確登錄；OpenAPI 登錄不會掛載路由。

前端 Feature／Block 範例使用各自的本機示例資料，不依賴此 API。此範例不新增登入、不建立帳號、不連線真實資料庫。

## 關聯文件

- [模組規範]：分層責任、引用與掛載方式。
- [OpenAPI 說明]：純描述檔的彙整方式。

[模組規範]: ../README.md
[OpenAPI 說明]: ../../../../../openapi/README.md
