# Feature 最小範例

**文件狀態：待核准。**

供工程師複製 Feature 的 api／comps／入口分層。此為教學範本，目前只掛在 /examples，不代表新增業務模組；實際功能仍依 [前端架構] 的兩個 Page 共用條件放置。

## 責任與使用

- index.tsx：ModuleTemplate Client Component，管理讀取、重新載入與錯誤狀態，卸載後不更新狀態。
- api/types.ts：本機示例 DTO；api/api.ts 每次回傳新的資料，不呼叫 HTTP 或 Server。接入真實 API 時改用共用 http，依契約整理型別。
- api/index.ts：資料存取與型別的公開匯出。
- comps/index.ts：TemplateList 只接收 id 與已翻譯標籤，不讀 Store、不呼叫 API。
- 畫面文字使用語系 moduleTemplate；資料只帶 labelKey，不將顯示文案寫入資料層。

複製到新功能後，更新名稱、型別、語系與真實資料來源；單頁功能放在該頁 _block。範例不建立帳號、不存入 Redux、不持久化，也不新增後端路由。

## 關聯文件

- [前端架構]：目錄責任、引用方向與 Feature 使用時機。

[前端架構]: ../../../docs/architecture.md
