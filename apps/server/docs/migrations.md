# 後端 Migration 規範

> **文件狀態：草稿。** 2026-11-18 依本聊天已確認的清洗決策修訂，待工程師核准。本文描述清洗後目標；程式、設定與資料庫尚未依本文變更。

規範新專案的結構變更，適用 Prisma／MySQL。本輪不操作資料庫。

## 本輪範本清洗例外

移除全部舊售服 Migration／業務 seed，僅保留精簡 Schema，不建立初始 Migration。這只適用本次 repository 清洗，不授權既有資料庫刪除已套用歷史。

## 新專案規則

- Schema、表文件與 Migration 一致；結構變更需 Migration，不以 db push／手動改表作交付。
- 新專案確認模型、核准文件、目標及授權後，建立自己的初始歷史。
- Development 用 migrate dev；正式／測試發布用核准歷史的 migrate deploy，不用 migrate dev 或 reset。
- 已套用歷史不得任意改寫／刪除，不能擴張本輪例外。
- SQL 檢視包含破壞性變更、資料搬移、外鍵、索引、utf8mb4／utf8mb4_0900_ai_ci，依 [資料庫規範] 及各表文件，不再檢查舊售服外鍵或金鑰定序。
- 套用與回退是獨立授權，文件核准不代表可執行 DB 命令。

[資料庫規範]: ./database.md
