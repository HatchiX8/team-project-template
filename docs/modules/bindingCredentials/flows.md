# bindingCredentials — 流程

> 說明 `companies.binding_key` 的自動產生與查看步驟，以及延到第二階段的排程輪替、手動操作與清空已綁定帳號。
>
> **文件狀態：已核准。** 2026-11-06 依工程師決策寫入 Key 生成函式 `generateBindingKey()` 的位置與介面，同日工程師重新核准。前一版本：依 2026-10-20 orgMaintenance 核對決策、2026-10-21 bindingCredentials 核對決策及 2026-11-04 `binding_key` 格式決策調整；2026-11-04; 2026-11-05 依 DEC-010 同步建立公司呼叫本模組 Key 生成函式；既有查看角色與第二階段範圍維持；決策索引見 [API 決策][api-decisions] 工程師核准。

## 適用範圍

本文件只描述 bindingCredentials 的操作與排程順序。

- 模組邊界與第一／第二階段範圍：[overview.md]
- 欄位狀態語意：[data-rules.md]
- 誰可以查看：[permissions.md]
- 建立公司、停用與再啟用公司的主檔操作：[orgMaintenance 流程][orgMaintenance-flows]
- 綁定驗證與重新綁定（`company_id` 清空之後）：[lineAuth 流程][lineAuth-flows]
- 第二階段刷新週期與已綁定帳號的影響：[ADR-0003]

第一階段（第一版）只有「建立公司時自動產生」與「manager／admin 由維護頁查看／複製」。Key 建立後不再改變，因此不影響已綁定的帳號。

## 建立公司時自動產生

1. 專案負責人或系統管理員在 [orgMaintenance] 建立客戶公司；內部公司由種子資料預建。
2. 依 DEC-010，維護後端呼叫 `generateBindingKey()` 取得新的 `binding_key`，以明文寫入 `companies.binding_key`（不加密），遵守 [data-rules.md] 的唯一性規則。函式位置、格式與重複處理見 [`binding_key` 格式與產生方式][binding-key-format]。公司與 Key 寫入必須全部成功或全部回滾。
3. 建立公司的回應不帶 `binding_key`，不論由專案負責人或系統管理員建立；需要時由這兩種角色依「查看」從維護列表取得。
4. 後續使用者綁定見 [lineAuth 流程][lineAuth-flows]（輸入須等於目前欄位值）。

## 查看

1. 專案負責人或系統管理員（見 [permissions.md]）開啟維護公司的列表。
2. 維護 API 後端通過最新 DB 授權後，直接查公司資料庫列，回傳當頁公司的 bindingKey；不另呼叫本模組程式或 API。不分公司狀態，pending、disabled 也可查看；沒有符合公司時回空列表。
3. 維護頁顯示並提供複製明文，不把 Key 存入 localStorage 或 Log；不因查看／複製而異動 Key。
4. 專案負責人或系統管理員將 Key 交給該公司的客戶或內部人員，供其依 [lineAuth 流程][lineAuth-flows] 綁定。查看不代表公司可綁，lineAuth 仍檢查 active。

介面見 [維護公司列表契約]。此分工不新增首版憑證單筆／批次查看 API。

## 公司停用與再啟用

由 [orgMaintenance] 執行；本模組不改變 `binding_key`：

1. 公司停用時保留原本的 `binding_key`。停用期間以該 Key 綁定，由 [lineAuth] 以「公司不可綁」拒絕。
2. 公司再啟用時沿用原本的 `binding_key`，不重新產生；該 Key 恢復可用於綁定。

## 例外與拒絕（第一階段）

| 情境 | 預期結果 |
| --- | --- |
| 非 manager、admin 由管理端嘗試查看 | 拒絕；見 [permissions.md] |
| 維護列表無符合公司 | 回空列表；見維護列表契約 |
| 綁定端憑證錯誤、為 `NULL` 或公司不可綁 | 見 [lineAuth] |

## 第二階段

以下延到第二階段，第一版不實作。

### 排程輪替（node-cron）

依 [ADR-0003]，以 `node-cron` 每 180 天整批覆寫目標公司的 `binding_key`。不經管理介面，不套用使用者角色矩陣；輪替後不發送通知。

1. 應用啟動時註冊排程，語意為固定每 180 天觸發一次整批（非依各公司個別計算滿 180 天）。具體 cron 運算式字面值由 server 實作決定，須符合 [背景工作規範][background-jobs-docs]。
2. 篩選 `status = active` 的公司；對每一家產生並明文寫入新 `binding_key`，遵守 [data-rules.md]。舊值覆寫後不保留。
3. 覆寫完成後：舊值不得再用於綁定比對，新綁定只接受新值；另執行「清空已綁定帳號」。
4. 某一家寫入失敗時：記 Log，繼續處理下一家；該家本輪不假設已成功（含清綁定或撤銷 refresh 任一步失敗）。重複觸發與其他失敗處理遵守 [背景工作規範][background-jobs-docs]。

### 手動核發

1. 系統管理員為指定公司核發 `binding_key`。
2. 系統以明文寫入 `companies.binding_key`。

### 手動輪替

系統管理員可對單一 `active` 公司手動輪替。

1. 覆寫新的非空明文 `binding_key`；舊值不保留。
2. 產品結果與排程輪替步驟 3 相同（見 [ADR-0003]）。
3. 手動輪替不重置排程節奏；下次整批仍依原本 180 天批次時間。

### 撤銷

1. 系統管理員將該公司 `binding_key` 設為 `NULL`；重新核發前不可再綁。
2. 綁定端對查無有效憑證與打錯 key 視為同一類拒絕（見 [lineAuth]）。
3. 另執行「清空已綁定帳號」。

### 清空已綁定帳號

1. 排程輪替、手動輪替或撤銷寫入 `binding_key` 時，**本模組**依公司 ID 將對應使用者的 `users.company_id` 設為 `NULL`。
2. 在同一業務操作內撤銷該批使用者所有有效 refresh（跨表更新 `refresh_tokens`；不呼叫 lineAuth）；`binding_key` 寫入、清綁定與撤銷 refresh 全部成功或全部回滾。
3. 使用者須依 [lineAuth 流程][lineAuth-flows] 以目前有效的 `binding_key` 重新綁定。
4. 交易完成後，以批次 API 取消該批使用者的圖文選單連結（每次最多 500 人）。失敗時記錄 Log，不回滾；使用者下次登入時，由 [lineAuth] 再取消一次（見 [lineAuth 流程 — 圖文選單切換][lineAuth-flows-richmenu]）。

### 第二階段例外與拒絕

| 情境 | 預期結果 |
| --- | --- |
| 公司不存在（手動操作） | 拒絕 |
| 非系統管理員嘗試手動操作 | 拒絕 |
| 公司非 `active`（手動核發／輪替／撤銷） | 拒絕 |
| 排程寫入失敗（例如 UNIQUE 衝突） | 該列本輪不假設已成功；記 Log，繼續其他公司 |
| 輪替後尚未重新綁定的使用者登入 | 見 [lineAuth] 與 [ADR-0003] |
| 撤銷後尚未重新核發即嘗試綁定 | 由 [lineAuth] 以「憑證不正確／找不到公司」拒絕（不單獨區分「已撤銷未核發」） |

## 關聯文件

- [overview.md]：模組概覽。
- [data-rules.md]：資料規則。
- [permissions.md]：權限。
- [ADR-0003]：第二階段刷新週期與已綁定帳號影響。
- [背景工作規範][background-jobs-docs]：第二階段排程的共用約定。
- [orgMaintenance 流程][orgMaintenance-flows]：建立、停用與再啟用公司。
- [lineAuth]：綁定驗證。
- [lineAuth 流程][lineAuth-flows]：綁定與重新綁定步驟。

[overview.md]: ./overview.md
[binding-key-format]: ./data-rules.md#binding_key-格式與產生方式
[data-rules.md]: ./data-rules.md
[permissions.md]: ./permissions.md
[ADR-0003]: ../../decisions/ADR-0003-binding-key-refresh-180-days.md
[background-jobs-docs]: ../../../apps/server/docs/background-jobs.md
[orgMaintenance]: ../orgMaintenance/overview.md
[orgMaintenance-flows]: ../orgMaintenance/flows.md
[lineAuth]: ../lineAuth/overview.md
[lineAuth-flows]: ../lineAuth/flows.md
[lineAuth-flows-richmenu]: ../lineAuth/flows.md#圖文選單切換

[api-decisions]: ../../api-contracts/orgMaintenance/README.md#已確認決策

[維護公司列表契約]: ../../api-contracts/orgMaintenance/list-companies.md
