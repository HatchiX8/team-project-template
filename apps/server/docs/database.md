# 資料庫規範

> 說明資料庫連線、Prisma 檔案位置、命名與所有資料表共用的基礎欄位。
>
> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

## 用途與常用做法

新增或調整資料表時，先閱讀對應的 [資料表文件]，依本文件約定修改 model，再依 [Migration 規範][Migration 定序與外鍵檢視要求] 處理結構變更。套用、驗證與回退見 [Migration Runbook]。模組業務規則見各模組 `data-rules.md`。

Prisma 是本專案使用的 ORM；schema 是資料模型定義，model 對應個別資料表。

## 長期原則

- 資料表文件、資料模型與實作必須保持一致；各表文件不得另訂與本文件衝突的共用規則。
- 資料庫名稱與應用程式名稱的對應要清楚，沿用下方命名約定。
- 資料庫連線資訊不可公開；文件與範例只能使用示意值。

## 專案設定與約定

### 工具選用

| 項目 | 專案約定 |
| --- | --- |
| 資料庫 | MySQL 8.4 |
| ORM | Prisma，作為 `apps/server` 唯一 ORM（[ADR-0001]） |
| 工具版本 | 對齊 Prisma 7.10（`prisma`／`@prisma/client`） |
| Server Driver Adapter | `@prisma/adapter-mariadb`，固定 `7.10.0`；連接既有 MySQL，不變更資料庫引擎 |

### 目錄與連線

| 內容 | 路徑或設定 |
| --- | --- |
| Prisma Client 與資料庫連線程式 | `apps/server/src/infrastructure/database` |
| Prisma 設定檔 | `apps/server/prisma.config.ts`（schema／migrations 路徑、資料庫連線 URL） |
| generator 與 datasource provider | `apps/server/prisma/schema.prisma` |
| 資料表 model | `apps/server/prisma/models/<table>.prisma`，一表一檔 |
| Migration | `apps/server/prisma/migrations` |
| 資料表文件 | `docs/schemas/<table>.md` |
| 連線環境變數 | Server 使用 `DATABASE_URL`；Development Prisma CLI 使用 `MIGRATION_DATABASE_URL` 與 `SHADOW_DATABASE_URL` |

```text
apps/server/
├─ prisma.config.ts       # schema／migrations 路徑；依環境選取 CLI 連線
└─ prisma/
   ├─ schema.prisma       # generator + datasource.provider（不放 model、不放 url）
   ├─ models/
   │  └─ <table>.prisma   # 一表一檔；檔名為 DB table 名（snake_case）
   └─ migrations/
```

- `schema.prisma` 必須位於設定的 schema 目錄根層（與 `models/`、`migrations/` 同層），不得放進 `models/`。
- 使用多檔 schema 時，`prisma.config.ts` 的 `schema` 必須指向該目錄（例如 `prisma`），不得只指向單一 `schema.prisma` 檔案，否則其他 `.prisma` 不會被載入。
- MD 與 Prisma 檔皆以 DB table 名命名，例如 `docs/schemas/users.md` 對應 `apps/server/prisma/models/users.prisma`（`@@map("users")`）。

`schema.prisma` 只宣告 generator 與 datasource 的 `provider`；本專案使用 Prisma 7.10，連線 URL 依 [Prisma 7 設定說明] 由 config 提供，不在 schema 內寫 `url`。

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
}
```

連線設定：

- Server 應用連線使用 `DATABASE_URL`（不可公開；範例僅 placeholder）；Development 遷移專用變數見下節。
- Prisma CLI 的連線 URL 寫在 `apps/server/prisma.config.ts` 的 `datasource.url`，不要寫進 `schema.prisma`。Development 讀取 `MIGRATION_DATABASE_URL`，Test／Production 維持 `DATABASE_URL`。
- [ADR-0001] 與本文件的連線設定修訂已由工程師核准；核准依工程師確認，不以程式現況代替。
- `apps/server` 的 Development／Test／Production 三種 `.env.*.example` 必須包含 `DATABASE_URL`。
- 變數說明同步寫入 [`docs/project/environments.md`][環境設定]。
- Server 連線生命週期與 Development 連線池依下方「Server Prisma 連線層」；未另確認的連線參數沿用所用 Driver 的預設，不自行新增覆寫。隔離等級與交易選項細節另見 [交易規範]，其中待確認事項仍不得當作正式決策。

```ts
import { defineConfig, env } from "prisma/config";

import {
  loadEnvironment,
  requireEnvironmentVariables,
} from "./src/config/environment.ts";

const { nodeEnv } = loadEnvironment();
const isDevelopment = nodeEnv === "development";
requireEnvironmentVariables(
  isDevelopment
    ? ["MIGRATION_DATABASE_URL", "SHADOW_DATABASE_URL"]
    : ["DATABASE_URL"],
);

export default defineConfig({
  schema: "prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env(isDevelopment ? "MIGRATION_DATABASE_URL" : "DATABASE_URL"),
    ...(isDevelopment ? { shadowDatabaseUrl: env("SHADOW_DATABASE_URL") } : {}),
  },
});
```

上述為沿用的 Prisma CLI 載入約定：共用載入器依系統 `NODE_ENV` 選取 `apps/server/.env.<環境>`，未設定時使用 `development`；系統已提供的變數不會被覆蓋。Development Prisma CLI 檢查兩個遷移專用變數，Test／Production CLI 只檢查 `DATABASE_URL`；Server 啟動檢查完整應用必填項目，不要求遷移專用變數，依 [環境設定][環境設定]。

### Server Prisma 連線層

2026-10-27 工程師確認以下連線方案，並於獨立唯讀驗證後確認最少閒置連線與日期轉換政策的修訂。Adapter 已在該次任務安裝；診斷連線可用不代表 Server 已接線或完整驗證完成。日期轉換依 [台北本地時間的日期轉換]，其完整可行性仍待驗證。

#### Adapter、Client 共用與連線來源

1. Server 採 `@prisma/adapter-mariadb@7.10.0`，搭配既有 Prisma Client；MySQL 維持 `8.4`。
2. 每個 Server 程序共用一組 Prisma Client、Adapter 與連線池，集中於 `apps/server/src/infrastructure/database`；各資料存取使用端共用該實例，不在每個請求重新建立或關閉。
3. Server 連線資訊取自 `DATABASE_URL`，使用應用帳號。Development 的帳號與目標依新專案環境設定，不改用 root、`MIGRATION_DATABASE_URL` 或 `SHADOW_DATABASE_URL`。

#### Development 連線池

以下數值只適用 Development，每個 Server 程序各自計算；不自動擴張為 Test／Production 的連線池配置。

| 項目 | Driver 參數 | 已確認值 | 單位與意義 |
| --- | --- | --- | --- |
| 連線上限 | `connectionLimit` | `5` | 每個連線池最多 5 條連線 |
| 最少閒置連線 | `minimumIdle` | `1` | 每個連線池以保留 1 條閒置連線為目標 |
| 建立連線逾時 | `connectTimeout` | `3000` | 毫秒，即 3 秒 |
| 取得連線等待 | `acquireTimeout` | `5000` | 毫秒，即 5 秒 |
| 閒置回收時間 | `idleTimeout` | `60` | 秒，不是毫秒 |

2026-10-27 本機獨立唯讀驗證中，Adapter 所用 MariaDB Driver `3.4.5` 在 `minimumIdle: 0` 時未建立連線，最後取得連線逾時；診斷時只將此參數改為 `1` 後可連線。工程師已確認將 Development 的最少閒置連線由 `0` 調整為 `1`，其餘參數維持原值。本節記錄配置決策，不表示已修改 Server 執行設定；這些數值不是容量或效能驗證結果，後續調整仍須經工程師確認。

#### 啟動、失敗與關閉

4. Server 載入並檢查環境設定後，先建立連線並以 `SELECT 1` 確認可用，成功才監聽 HTTP。失敗時釋放已取得的資源並以非零狀態結束；初期不新增啟動連線的自動重試。錯誤資訊仍須遵守連線憑證不可公開的原則。
5. 關閉程序收到 `SIGINT`／`SIGTERM` 時，先停止接收新請求，讓既有請求收尾，再釋放 Prisma Client／連線池資源；不在請求處理中呼叫共用 Client 的 `$disconnect()`。
6. 關閉總期限為 `10` 秒，包含停止接收請求、既有請求收尾與資源釋放，不按階段各自重新計算 10 秒；未完成釋放時不得記錄為正常關閉完成。

上述生命週期不改變既有 API 契約、交易隔離等級或業務寫入重試政策。日期轉換政策依下節；其實作與完整驗證尚未完成，接線或 `SELECT 1` 成功均不能作為台北本地時間處理已正確的證明。

### 台北本地時間的日期轉換

2026-10-27 工程師確認以下 DateTime 與純日期方案。本節是後續實作與驗證的依據；不代表轉換已接線、寫入已驗證或日期問題已解決。完整可行性另見 [Adapter 日期轉換的完整可行性]。

#### DateTime 輸入、輸出與查詢條件

- 資料庫維持保存台北本地時間；應用層的 JavaScript `Date` 保持真實時間點語意。轉換集中於 `apps/server/src/infrastructure/database` 的共用資料存取邊界，業務模組不得各自加減八小時。
- 輸入必須是有效的 `Date`。文字輸入先透過共用方法解析並明確指定時區，避免依作業系統猜測；對外輸入格式仍由各 API Contract 定義，本節不變更契約。
- 傳入 SQL 時，將時間點換算為台北年月日時分秒，讓 MySQL `DATETIME` 收到台北本地時間；讀回時，將資料庫的年月日時分秒視為台北時間，還原成正確的 JavaScript `Date`。
- 日期等值、大小比較與區間條件必須使用與寫入參數相同的轉換。查詢台北整天時，採當天台北午夜（含）至隔天台北午夜（不含）的區間。
- 轉換必須保留毫秒與 `null`，且不得修改呼叫端原本的 `Date`。不得對所有字串或 JSON 內容一律套用時間偏移。
- 保留既有 `@default(now())`；每條應用資料庫連線須維持 `time_zone='+08:00'`，資料庫預設時間讀回時仍經相同轉換。設定時區不能取代日期轉換驗證。

以下為已確認政策的預期結果示例，不是已完成的實作驗證：

| 位置 | 預期值 |
| --- | --- |
| 業務程式的時間點，以台北表示 | `2026-10-27T15:00:00.123+08:00` |
| SQL 的 `DATETIME` 文字 | `2026-10-27 15:00:00.123` |
| 讀回的 JavaScript `Date`，以 ISO UTC 表示 | `2026-10-27T07:00:00.123Z` |
| 將讀回值以台北時間顯示 | `2026-10-27 15:00:00.123` |

#### 純日期

純日期沒有時刻與時區語意，不套用上述 DateTime 的台北時間轉換。本輪移除專案日期；以下保留為未來純日期欄位的通用約定，不表示精簡 Schema 仍有 Project。

- 共用方法以 `YYYY-MM-DD` 表示純日期，並驗證日期確實存在。
- 傳給 Prisma 時，以該日期的 UTC 午夜 `Date` 作為傳遞格式；這是配合 Prisma 型別的表示方式，不代表業務日期具有 UTC 時區。
- 讀回時，使用該傳遞值的 UTC 年月日還原日期文字，不轉成台北時刻後再套用 DateTime 規則。
- 純日期查詢條件使用相同共用方法；可空日期保留 null。API 對外格式仍由各 Contract 確認。

例如純日期 `2026-10-27`，傳給 Prisma 的值為 `2026-10-27T00:00:00.000Z`，資料庫保存及還原後的日期均須為 `2026-10-27`。此例也是預期行為，不代表寫入路徑已驗證。

### 開發遷移與 shadow database

清洗後只保留精簡 Schema，移除舊 Migration／業務 seed；不指定舊售服庫名、帳號或歷史 15 個外鍵。新專案採獨立應用庫、shadow 庫與遷移帳號，Server 不使用 root／遷移帳號。詳見 [Migration Runbook]。

資料表維持 utf8mb4／utf8mb4_0900_ai_ci，移除公司綁定金鑰欄位定序例外；保留外鍵依各表文件。刪除範本的 Migration 不代表可對既有庫刪歷史、刪表或 reset。

### 資料表與欄位命名

| 層級 | 慣例 | 範例 |
| --- | --- | --- |
| 資料庫 table／column | `snake_case` | `users`、`create_id` |
| Prisma model | `PascalCase` | `User` |
| Prisma 欄位、Service／Type／參數 | `camelCase` | `createId`、`roleId` |
| DB 對應 | `@map`／`@@map` | `@map("create_id")`、`@@map("users")` |

後端取用的參數名、object 與 Type 的 key 一律為 camelCase；不得在應用層直接使用 snake_case 欄位名。專案級通用命名（非 DB／Prisma）仍見 `docs/project/conventions.md`；資料庫與 Prisma 命名以本文件為準。

### 所有資料表的基礎四欄

專案內任何資料表都必須包含下列稽核欄位；新建表不得省略。各表的 `docs/schemas/<table>.md` 與 `prisma/models/<table>.prisma` 必須包含這四欄。

| DB 欄位 | Prisma 欄位 | 用途 | 型別與要求 |
| --- | --- | --- | --- |
| `create_id` | `createId` | 建立者識別 | `CHAR(36)`（Prisma：`String @db.Char(36)`）；語意對齊 [`users.id`][users.id]；不建立 FK；必填 |
| `create_time` | `createTime` | 建立時間 | `DateTime`；`@default(now())`；語意為本地時區當下時間（見下方時區策略） |
| `update_id` | `updateId` | 最後更新者識別 | 同 `create_id` 型別；不建立 FK；可為 `null` |
| `update_time` | `updateTime` | 最後更新時間 | `DateTime`；語意同本地時區；可為 `null` |

建立與更新語意：

- 第一次建立列：必須寫入 `createId`；`createTime` 由 `@default(now())`（或等價）填入；`updateId` 與 `updateTime` 必須為 `null`。
- `createId`／`updateId` 一般由 middleware 取得的 `user_id`（對應 `users.id`）寫入。無操作者屬罕見情境，改用專案約定的系統常數 UUID；常數名稱、值與維護處待實作時補上，本文件不臆造常數。
- 後續更新：寫入 `updateId`，並將 `updateTime` 設為當下本地時間。
- 禁止對 `updateTime` 使用 Prisma `@updatedAt`（該屬性會在建立時一併填值，違反「首次建立時 `update_time` 為 null」）。
- 時區策略：稽核欄位存進資料庫的時間語意依 [環境設定]（`Asia/Taipei`、MySQL `time_zone='+08:00'`）；本文件不重列環境細節。不以 UTC 正規化為本專案稽核欄位慣例。
- `create_id`／`update_id` 僅存 UUID 字串，語意對齊 `users.id`，不綁定資料庫外鍵，不強制參考完整性。

```prisma
createId   String    @map("create_id") @db.Char(36)
createTime DateTime  @default(now()) @map("create_time")
updateId   String?   @map("update_id") @db.Char(36)
updateTime DateTime? @map("update_time")
```

本文件不定義查詢效能、索引策略、交易邊界或快取。各表索引與約束見對應 `docs/schemas/<table>.md`；快取不在本文件範圍。交易見 [交易規範]。

## 待確認事項

### Adapter 日期轉換的完整可行性

**背景**

本案維持 [環境設定] 與上方稽核欄位約定。2026-10-27 的本機獨立唯讀驗證使用 MySQL `8.4.11`、應用帳號與 `+08:00` session，確認未包裝的 Adapter 會將台北 `15:00` 日期參數轉成 SQL `07:00`，並將 SQL 本地 `15:00` 讀成台北 `23:00`；另觀察到跨日、整天區間偏移與毫秒保留。此結果與 [Adapter 7.10 日期轉換原始碼] 一致；日期來回後相等仍可能掩蓋 SQL 端的時間錯誤。

工程師已確認上方 DateTime、純日期與 Development 連線池修訂。唯讀 `SELECT` 結果不代表轉換包裝已實作，也不證明實際寫入、交易或關聯查詢已正確。

**待決定問題**

共用邊界的具體實作能否完整落實已確認政策？優先評估包裝既有 Adapter、依參數與結果型別處理；這是工程師已確認的評估方向，不表示該包裝已證明可行或可供業務使用。

後續由 Developer 在另行授權範圍內確認以下項目；本次文件同步不操作資料庫，也不授權寫入驗證：

1. 區分 DateTime 與 `@db.Date` 的參數及結果，確認不重複轉換、不修改原始值，且能處理跨日、毫秒、`null` 與查詢條件。
2. 核對交易、巢狀操作及關聯查詢的日期是否均經過正確轉換；關聯資料若以 JSON 回傳，不能只處理最外層日期，也不能任意掃描所有 JSON 字串加減時間。
3. 同時核對 SQL 端日期文字與 JavaScript 預期值；不得只以連線時區或日期來回相等判定成功。原生 SQL 與資料庫運算式的日期語意也須釐清，不能假設所有參數都可自動辨識。
4. 確認每條應用連線的 session 時區，以及 `now()` 等資料庫預設時間與應用程式傳入時間的一致性；實際寫入、交易及關聯路徑另經授權驗證後，才能回報對應路徑可用。

**決策結果**

待確認。日期政策與 Development `minimumIdle: 1` 已由工程師確認並移至正式約定；具體包裝實作的完整可行性、實際寫入路徑與相關驗證結果仍未定案，不得宣稱日期問題已解決。

## 關聯文件

- [ADR-0001：採用 Prisma 與 MySQL][ADR-0001]
- [資料表 Schema 說明][資料表文件]
- [Migration 規範][Migration 定序與外鍵檢視要求]
- [Migration Runbook]
- [環境設定]
- [交易規範]
- [後端架構]
- [模組文件說明]
- [Database 基礎設施說明]
- [Prisma 7 設定說明]：Prisma 7 的 URL 放置位置與環境載入。
- [Prisma shadow database 說明]：開發遷移的暫存資料庫與權限要求。

[環境設定]: ../../../docs/project/environments.md
[ADR-0001]: ../../../docs/decisions/ADR-0001-prisma-mysql.md

[MySQL GRANT 說明]: https://dev.mysql.com/doc/refman/8.4/en/grant.html
[MySQL 帳號 Host 說明]: https://dev.mysql.com/doc/refman/8.4/en/account-names.html
[MySQL CREATE USER 說明]: https://dev.mysql.com/doc/refman/8.4/en/create-user.html
[Prisma 7 設定說明]: https://docs.prisma.io/docs/guides/upgrade-prisma-orm/v7
[Prisma shadow database 說明]: https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/shadow-database
[Migration 定序與外鍵檢視要求]: ./migrations.md

[台北本地時間的日期轉換]: #台北本地時間的日期轉換
[Adapter 日期轉換的完整可行性]: #adapter-日期轉換的完整可行性
[Adapter 7.10 日期轉換原始碼]: https://github.com/prisma/prisma/blob/7.10.0/packages/adapter-mariadb/src/conversion.ts

[Migration Runbook]: ../../../docs/runbooks/migration.md

[資料表文件]: ../../../docs/schemas/README.md
[交易規範]: ./transactions.md
[users.id]: ../../../docs/schemas/users.md
[後端架構]: ./architecture.md
[模組文件說明]: ../../../docs/modules/README.md
[Database 基礎設施說明]: ../src/infrastructure/database/README.md
