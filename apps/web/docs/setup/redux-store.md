# 前端 Redux 基礎接線

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

說明 Store 責任，適用 src/store、Provider 及 Root Layout。

## 保留

makeStore 建立獨立實例，不跨 Server 請求共用；Provider 掛載期間保留同一實例，Typed Hooks 從實際 Store 推導，DevTools 僅非 production 啟用。

保留 auth 與 feedback：auth 在記憶體保存狀態、access token、使用者 id／name／roleId；feedback 為不持久化 Toast 佇列。不宣稱 RootState 為空。

## 移除與整合

移除 pictureUrl、companyName、頭像持久化與僅服務此用途的 persist 接線；依使用端清理無用依賴，不加入假偏好狀態。

Provider 不發起登入、換票或業務請求；保留 session 擴充，不提供預設帳號。詳見 [狀態管理]。

[狀態管理]: ../state-management.md
