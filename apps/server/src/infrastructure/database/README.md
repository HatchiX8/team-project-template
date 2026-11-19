# Database

> Server 共用的 Prisma／MySQL 連線層，負責 Client 共用、連線池管理與資料庫邊界的日期轉換，供各業務模組的資料存取程式使用。
>
> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

## 用途與檔案分工

本目錄集中處理 Server 與資料庫之間的共用技術行為。各模組共用這裡的 Client，避免每個請求重新建立連線，也避免各功能自行加減八小時。

| 檔案 | 負責內容 |
| --- | --- |
| [client.ts] | 透過 `getPrismaClient()` 取得程序共用的 Prisma Client；組合 Adapter 與連線池，提供啟動連線檢查及關閉資源的方法 |
| [connection-pool.ts] | 讀取並檢查 `DATABASE_URL`、拒絕 root／遷移帳號，套用 Development 連線池配置；每次取得連線時檢查同一條 session 的時區是否為 `+08:00` |
| [taipei-adapter.ts] | 包裝官方 Adapter，依 `DATETIME`／`DATE` 型別處理查詢參數與結果；交易介面也使用相同轉換，無法判定語意的日期參數會拒絕執行 |
| [dates.ts] | 提供明確時區的日期解析、純日期與整天區間工具，以及原生 SQL 日期參數方法；內部編碼／解碼方法只供 Adapter 邊界使用 |

Prisma schema 與 Migration 位於 [prisma 目錄]，個別表結構見 [資料表文件]。各模組自己的查詢與業務規則仍由各自的資料存取與業務程式負責。

## 如何使用

各模組透過 `getPrismaClient()` 取得共用實例，不自行 `new PrismaClient()`，也不在單次請求結束時呼叫 `$disconnect()`。

### 共用的是什麼

`getPrismaClient()` 是「取得共用 Client」的入口，可以在不同模組的 Repository 重複呼叫。第一次呼叫時建立 Client、Adapter 與連線池，之後的呼叫直接回傳已保存的同一個 Client；啟動階段再由 `connectDatabase()` 驗證資料庫可連線。

| 情境 | 實際行為 |
| --- | --- |
| 不同 Repository 各呼叫一次 | 在同一個 Server 程序內取得同一個 Client 與連線池 |
| 多個請求同時查詢 | 各自執行自己的查詢，由連線池分配可用連線；不保證使用同一條 MySQL 連線 |
| 再次呼叫相同查詢 | 仍會執行查詢；共用 Client 不代表快取上次的查詢結果 |
| 多個查詢需要一起成功或回滾 | 共用 Client 不會自動形成交易，仍須由業務流程明確使用交易介面 |
| Server 重啟或啟動另一個程序 | 每個程序各自建立一組 Client 與連線池，不跨程序共用 |

共用實例由 Server 關閉流程釋放。若明確呼叫 `disconnectDatabase()` 並成功完成，保存的實例會清除；之後再呼叫 `getPrismaClient()` 才會重新建立。一般業務請求不負責這個生命週期。

### 通用帳號查詢範例

以下是清洗後 User 模型的使用示意，不表示實際 model 已更新或執行過查詢。

~~~typescript
const db = getPrismaClient();
const user = await db.user.findUnique({
  where: { id: userId },
  select: { id: true, name: true, roleId: true, status: true },
});
~~~

使用端仍須依核准 API 執行授權與回應投影；共用 Client 不替代權限檢查。移除原公司／專案查詢示例，日期政策仍依資料庫規範。

## 範例一：依公司代碼查詢公司

例如公司維護功能需要依代碼取得公司的名稱與狀態時，由該模組的 Repository 取得 Client，再呼叫對應 model。`getPrismaClient()` 本身不會查公司資料，真正執行查詢的是 `prisma.company.findUnique()`。

```typescript
import { getPrismaClient } from "@/infrastructure/database/client.js";

export async function findCompanyByCode(code: string) {
  const prisma = getPrismaClient();
  return prisma.company.findUnique({
    where: { code },
    select: { id: true, name: true, status: true },
  });
}
```

### 範例二：查詢某公司在台北某一天建立的專案

例如清單或報表需要依建立日期篩選專案時，使用 `taipeiDayRange()` 取得整天區間，避免自己拼接午夜或加減八小時。這個 Repository 即使再次呼叫 `getPrismaClient()`，仍與前例共用同一個程序內的 Client。

```typescript
import { getPrismaClient } from "@/infrastructure/database/client.js";
import { taipeiDayRange } from "@/infrastructure/database/dates.js";

export async function listProjectsCreatedOn(companyId: string, date: string) {
  const prisma = getPrismaClient();
  return prisma.project.findMany({
    where: { companyId, createTime: taipeiDayRange(date) },
    select: { id: true, name: true, createTime: true },
  });
}
```

當 `date` 為 `2026-10-27` 時，查詢台北 `10/27 00:00:00`（含）至 `10/28 00:00:00`（不含）的資料；`createTime` 的參數與讀回值由 Adapter 統一轉換。

### 範例三：依專案開始日期篩選，並還原純日期文字

專案開始日 `startDate` 是 `DATE`，只代表某一天。需要查詢某天開始的專案時，使用純日期工具，避免把日期當成台北午夜時間點而偏移到前一天。

```typescript
import { getPrismaClient } from "@/infrastructure/database/client.js";
import {
  formatDateOnly,
  parseDateOnly,
} from "@/infrastructure/database/dates.js";

export async function listProjectsStartingOn(companyId: string, date: string) {
  const prisma = getPrismaClient();
  const projects = await prisma.project.findMany({
    where: { companyId, startDate: parseDateOnly(date) },
    select: { id: true, startDate: true },
  });
  return projects.map((project) => ({
    id: project.id,
    startDate: formatDateOnly(project.startDate),
  }));
}
```

以上都是資料存取用法示例，沒有建立新的 API 或模組功能。實際使用時，由上層依已核准規範確認輸入、權限與可見範圍，再組合查詢條件；API 輸出格式依各 Contract 定義。

### 何時建立與關閉連線

Server [啟動入口] 負責呼叫 `connectDatabase()`，驗證成功後才監聽 HTTP；關閉時先停止接收請求，再呼叫 `disconnectDatabase()` 釋放 Client 與連線池。完整啟動所需的環境值見 [環境設定]。

## 日期處理的用途

日期處理包含時間語意轉換，不只是把日期排成顯示文字。資料庫保存台北本地時間，JavaScript `Date` 則表示真實時間點；兩者由 Adapter 在資料存取邊界銜接，保留毫秒與 `null`。

| 使用情境 | 使用方式 |
| --- | --- |
| 一般 `DATETIME` 欄位或篩選條件 | 傳入有效 `Date`，由共用 Adapter 轉換；文字可先用 `parseDateTime()` 解析，必須包含明確時區及秒數 |
| 台北整天查詢 | `taipeiDayRange("YYYY-MM-DD")` 產生當天午夜（含）至隔天午夜（不含）的 `gte`／`lt` 條件 |
| `DATE` 純日期，例如專案起訖日 | `parseDateOnly("YYYY-MM-DD")` 產生 Prisma 所需的 UTC 午夜傳遞值；讀回用 `formatDateOnly()` 還原日期文字，不套用 DateTime 時區偏移 |
| 原生 SQL 日期參數 | DateTime 使用 `sqlDateTime(date)`，純日期使用 `sqlDateOnly("YYYY-MM-DD")`；以參數化查詢傳入文字，並在 SQL 明確 `CAST` 為 `DATETIME(3)` 或 `DATE` |

例如台北 `2026-10-27 15:00:00.123`，資料庫保存相同的本地年月日時分秒；讀回的 `Date` 以 ISO UTC 表示為 `2026-10-27T07:00:00.123Z`，再以台北時間顯示仍是下午三點。純日期 `2026-10-27` 則只代表該日，不具有時刻與時區語意。

日期政策與詳細預期行為見 [日期轉換規範]；本目錄不制定各 API 的輸入、輸出格式。

## 目前限制

- 連線池檢查 session 時區，沒有自動修改 MySQL 時區；環境須先符合 [環境設定]。
- `DATABASE_URL` 目前不接受額外的 query 參數或 fragment，不能靠 URL 自行加入尚未支援的 Driver 設定。
- 原生 SQL 直接傳入 `Date` 時，Prisma 沒有提供足以區分 `DATE`／`DATETIME` 的型別資訊，因此會被拒絕；請使用上表的明確參數方法。
- 目前未支援 `relationJoins` 的 JSON 日期回傳路徑、日期陣列參數或 `DATE`／`DATETIME` 以外的日期型別；不得假設任意 JSON 中的日期文字都會轉換。
- 已有唯讀日期驗證結果，不代表實際寫入、交易與關聯資料讀回已完整驗證；剩餘項目見 [完整可行性待確認]。

## 關聯文件

- [資料庫規範]：工具選型、共用欄位、帳號與連線生命週期。
- [環境設定]：環境變數及台北時區政策。
- [資料表文件]：各表欄位與關聯。
- [ADR-0001]：採用 Prisma 與 MySQL 的決策背景。

[client.ts]: ./client.ts
[connection-pool.ts]: ./connection-pool.ts
[taipei-adapter.ts]: ./taipei-adapter.ts
[dates.ts]: ./dates.ts
[啟動入口]: ../../index.ts
[prisma 目錄]: ../../../prisma
[資料庫規範]: ../../../docs/database.md
[日期轉換規範]: ../../../docs/database.md#台北本地時間的日期轉換
[完整可行性待確認]: ../../../docs/database.md#adapter-日期轉換的完整可行性
[環境設定]: ../../../../../docs/project/environments.md
[資料表文件]: ../../../../../docs/schemas/README.md
[ADR-0001]: ../../../../../docs/decisions/ADR-0001-prisma-mysql.md
