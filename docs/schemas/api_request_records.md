# api_request_records

> **文件狀態：已核准。** 已依工程師授權同步全路由合併限流與各路由累計拒絕次數的紀錄語意。欄位型別與實體約束維持既有結構，未修改 Prisma schema 或資料庫。

## 用途與模組

- **用途**：API 請求頻率／超限紀錄（聚合）。
- **所屬模組**：存取紀錄模組（accessRecords）。
- **Prisma model**：`ApiRequestRecord`
- **對應 Prisma 路徑**：`apps/server/prisma/models/api_request_records.prisma`
- **模組 data-rules**：[`docs/modules/accessRecords/data-rules.md`](../modules/accessRecords/data-rules.md)

## 寫入規則摘要

詳細業務規則見模組 data-rules；本處僅摘要與欄位相關的約束：

- 限流計數採使用者＋分鐘窗（已登入）或 IP＋分鐘窗（未登入），所有路由共用額度；成功、錯誤及超限後被拒絕的請求都計入。
- 本表仍保留正規化路由，紀錄聚合鍵與限流計數鍵分開：
  - 有 `user_id`：`user_id` + 正規化 `route` + 1 分鐘窗 `window_start`。
  - 無 `user_id`：`ip` + 正規化 `route` + `window_start`。
- `window_start`：秒／毫秒歸零；本地時區語意。
- 應用／中介層先累計全路由總次數，超過環境設定上限時才觸發本表超限紀錄的 insert／update；當前路由自身是否超限不作為落庫門檻。上限變數與完整業務規則見 [accessRecords 資料規則][access-data-rules]，設定定義見 [環境設定][rate-limit-environment]。
- `request_count` 表示同一紀錄聚合鍵、同一分鐘窗內，因超限被拒絕的該路由請求次數。該路由首次被拒絕為 `1`，後續依該路由累計拒絕次數更新；不含超限前放行的請求，不填全路由總數，詳見 [超限紀錄次數定義][access-count-rules]。
- 紀錄寫入失敗可能造成缺列或次數未更新，不保證完整補回；本表不是完整流量或完整拒絕請求統計來源，且不作為限流計數依據。失敗時仍回 `429`，處理步驟見 [accessRecords 流程][access-flows]。
- `route` 存正規化 route（如 `/api/reports/:id`），不存原始 URL（含資源 id／query）。
- 有 `user_id` 的列可存 `ip` 作參考，但不以 IP 參與該列聚合鍵。
- 閾值不另建欄位。

## 欄位

| DB 欄位 | Prisma 欄位 | 型別 | 可空 | 預設 | 約束 | 語意 |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `id` | `BIGINT`（Prisma：`BigInt @id @default(autoincrement())`） | 否 | `AUTO_INCREMENT` | `PRIMARY KEY` | 紀錄列唯一識別碼 |
| `ip` | `ip` | `VARCHAR(45)`（Prisma：`String @db.VarChar(45)`） | 否 | 無 | 無 `user_id` 時為業務聚合鍵之一；見下方實體約束 | 來源 IP（相容 IPv6 文字）；無 `user_id` 時為聚合鍵一部分，有 `user_id` 時為參考 |
| `user_id` | `userId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | `NULL` | 有值時為業務／DB 唯一鍵之一；無 DB FK | 已認證使用者；未登入不填。寫入時若有值須對應有效 `users.id`；使用者硬刪除後本表保留原值，不得設 `NULL` |
| `route` | `route` | `VARCHAR(200)`（Prisma：`String @db.VarChar(200)`） | 否 | 無 | 紀錄聚合鍵之一，不參與限流計數鍵 | 正規化 API route |
| `window_start` | `windowStart` | `DateTime` | 否 | 無 | 聚合鍵之一 | 該 1 分鐘統計窗起點 |
| `request_count` | `requestCount` | `INT`（Prisma：`Int`） | 否 | 無 | 無 | 同一紀錄鍵、同一分鐘窗內該路由因超限被拒絕的累計次數；首次為 1，不是全路由總數，寫入失敗可能缺漏 |
| `create_id` | `createId` | `CHAR(36)`（Prisma：`String @db.Char(36)`） | 否 | 無 | 無 FK | 建立者識別 |
| `create_time` | `createTime` | `DateTime` | 否 | `@default(now())` | — | 建立時間 |
| `update_id` | `updateId` | `CHAR(36)`（Prisma：`String? @db.Char(36)`） | 是 | 無 | 無 FK | 最後更新者識別 |
| `update_time` | `updateTime` | `DateTime?` | 是 | 無 | — | 最後更新時間 |

基礎四欄共用規則見 [`apps/server/docs/database.md`](../../apps/server/docs/database.md)。

## 索引與唯一約束

紀錄業務唯一性（同紀錄鍵至多一列，與不含路由的限流計數鍵不同；同窗後續超限請求依該路由累計拒絕次數更新 `request_count`）：

| 類型 | 欄位 | 適用 | 說明 |
| --- | --- | --- | --- |
| `PRIMARY KEY` | `id` | 全部 | 主鍵 |
| 業務唯一 | `(user_id, route, window_start)` | `user_id` 有值 | 依使用者與路由保存紀錄 |
| 業務唯一 | `(ip, route, window_start)` | `user_id` 為空 | 依 IP 與路由保存紀錄 |

實體約束（方案 A；與模組 data-rules 一致）：

| 類型 | 欄位 | 說明 |
| --- | --- | --- |
| `UNIQUE` | `(user_id, route, window_start)` | DB 強制有 `user_id` 的聚合唯一 |
| `INDEX` | `(ip, route, window_start)` | 支援無 `user_id` 的查詢／upsert；唯一性由應用層保證，不建全域 UNIQUE（避免同 IP 不同使用者互斥） |
| `INDEX` | `user_id` | 依使用者查詢 |
| `INDEX` | `window_start` | 依時間窗查詢／清理 |

Prisma model 須與上表實體約束一致：有 user 鍵 UNIQUE、IP 複合索引、且 `userId` 不以 `@relation`／DB FK 連到 `users`（見下節）。若 model 仍含 `User` relation 或 `onDelete: Restrict`／`SetNull`，須另行以 Developer 任務對齊。

## 關聯（FK／參照）

| 方向 | 本表欄位 | 對照表／欄位 | DB FK | 說明 |
| --- | --- | --- | --- | --- |
| 邏輯參照 | `user_id` | [`users.id`](./users.md) | 否 | 僅存 UUID 字串。寫入時若有值須對應有效使用者；硬刪除使用者後保留字串。不建 FK，以免 `RESTRICT` 擋刪或 `SET NULL` 清空 |

`create_id`／`update_id` 僅存 UUID 字串，不建立 FK（全表共用規則）。

## 關聯文件

- [accessRecords — data-rules](../modules/accessRecords/data-rules.md)
- [後端 Log 規範](../../apps/server/docs/logging.md)（執行期檔案 Log；與本表分工）

[access-data-rules]: ../modules/accessRecords/data-rules.md
[access-count-rules]: ../modules/accessRecords/data-rules.md#超限紀錄次數定義
[access-flows]: ../modules/accessRecords/flows.md#api-超限聚合流程
[rate-limit-environment]: ../project/environments.md#api-限流上限
