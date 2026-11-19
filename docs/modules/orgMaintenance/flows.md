# 通用人員管理流程

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

適用 /maintenance 與 [人員 API]，不含登入及帳號初始化。

## 查詢

GET /api/users 提供姓名 keyword 與分頁；移除 customer／staff 頁籤、type、公司、綁定與最近登入欄位。keyword／pageSize 改變時回第一頁；空清單、未授權與查詢失敗分開呈現。

## 更新

1. 編輯姓名、角色及啟停；PATCH 只傳異動欄位。
2. Server 依序驗證認證／admin、請求、目標與角色，並於同一交易執行 [資料規則] 及更新。
3. 成功回 200、data:null，Web 重取列表。重取失敗提示「操作成功，但列表更新失敗」，不可重送寫入。
4. 失敗保留表單；最後啟用 admin 受保護，回 LAST_AVAILABLE_ADMIN。
5. 本人降級／停用可能使後續查詢拒絕，分別呈現已完成寫入及後續授權結果。

不恢復 AppShell；頁面保留自己的查詢、表格及表單。未接入登入時顯示未授權或尚未接入狀態，不放入假 admin。

[人員 API]: ../../api-contracts/orgMaintenance/README.md
[資料規則]: ./data-rules.md
