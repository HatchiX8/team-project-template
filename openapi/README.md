# OpenAPI 規格產生

> **文件狀態：草稿。** 2026-11-18 依本聊天已確認的清洗決策修訂，待工程師核准。本文描述清洗後目標；程式、設定與資料庫尚未依本文變更。

說明清洗後的描述維護，適用 openapi.yaml 及 Server 產生器。

## 目標與現況

後續 Developer 須移除公司、專案、報修、統計、稽核與登入綁定描述，只保留核准的 [人員 API]、健康檢查，以及實際登錄且仍保留的範例端點。不以產生器現況反推規格。

本輪只改文件，產生器與 openapi.yaml 仍可能含舊業務，尚未重新產生；不將本文視為已同步。

## 產生方式

依核准 [API 入口] 修改實作與產生器，再從根目錄執行 npm run openapi:generate，檢視輸出與契約是否一致。不手改生成產物代替更新來源。

Swagger UI 尚未掛載；本輪不新增互動試打介面或執行任何業務 API。

[人員 API]: ../docs/api-contracts/orgMaintenance/README.md
[API 入口]: ../docs/api-contracts/README.md
