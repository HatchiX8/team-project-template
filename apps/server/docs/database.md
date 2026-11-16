# 資料庫規範

> 說明資料庫連線、Prisma 檔案位置、命名與所有資料表共用的基礎欄位。
>
> **文件狀態：已核准。** 2026-11-05 依工程師決策新增 `companies.binding_key` 的欄位定序例外，同日工程師重新核准。先前版本：連線 URL 放置位置已對齊 Prisma 7.10 實作。決策背景見 [ADR-0001](../../../docs/decisions/ADR-0001-prisma-mysql.md)。

## 用途與常用做法

新增或調整資料表時，先閱讀對應的 [資料表文件](../../../docs/schemas/README.md)，依本文件約定修改 model，再依 [Migration 規範](./migrations.md) 處理結構變更。套用、驗證與回退見 [Migration Runbook](../../../docs/runbooks/migration.md)。模組業務規則見各模組 `data-rules.md`。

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
| ORM | Prisma，作為 `apps/server` 唯一 ORM（[ADR-0001](../../../docs/decisions/ADR-0001-prisma-mysql.md)） |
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
- 變數說明同步寫入 [`docs/project/environments.md`](../../../docs/project/environments.md)。
- Server 連線生命週期與 Development 連線池依下方「Server Prisma 連線層」；未另確認的連線參數沿用所用 Driver 的預設，不自行新增覆寫。隔離等級與交易選項細節另見 [交易規範](./transactions.md)，其中待確認事項仍不得當作正式決策。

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

上述為目前 `prisma.config.ts` 的載入方式：共用載入器依系統 `NODE_ENV` 選取 `apps/server/.env.<環境>`，未設定時使用 `development`；系統已提供的變數不會被覆蓋。Development Prisma CLI 檢查兩個遷移專用變數，Test／Production CLI 只檢查 `DATABASE_URL`；Server 啟動檢查完整應用必填項目，不要求遷移專用變數，依 [環境設定][環境設定]。

### Server Prisma 連線層

2026-10-27 工程師確認以下連線方案，並於獨立唯讀驗證後確認最少閒置連線與日期轉換政策的修訂。Adapter 已在該次任務安裝；診斷連線可用不代表 Server 已接線或完整驗證完成。日期轉換依 [台北本地時間的日期轉換]，其完整可行性仍待驗證。

#### Adapter、Client 共用與連線來源

1. Server 採 `@prisma/adapter-mariadb@7.10.0`，搭配既有 Prisma Client；MySQL 維持 `8.4`。
2. 每個 Server 程序共用一組 Prisma Client、Adapter 與連線池，集中於 `apps/server/src/infrastructure/database`；各資料存取使用端共用該實例，不在每個請求重新建立或關閉。
3. Server 連線資訊取自 `DATABASE_URL`，使用應用帳號。Development 的帳號與目標沿用下方「開發遷移與 shadow database」的配置，不改用 root、`MIGRATION_DATABASE_URL` 或 `SHADOW_DATABASE_URL`。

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

純日期沒有時刻與時區語意，不套用上述 DateTime 的台北時間轉換。目前對象是 [專案資料表] 的 `Project.startDate` 與 `Project.endDate`（`DateTime @db.Date`）。

- 共用方法以 `YYYY-MM-DD` 表示純日期，並驗證日期確實存在。
- 傳給 Prisma 時，以該日期的 UTC 午夜 `Date` 作為傳遞格式；這是配合 Prisma 型別的表示方式，不代表業務日期具有 UTC 時區。
- 讀回時，使用該傳遞值的 UTC 年月日還原日期文字，不轉成台北時刻後再套用 DateTime 規則。
- 純日期查詢條件使用相同共用方法；`endDate: null` 保留。API 對外格式仍由各 Contract 確認。

例如純日期 `2026-10-27`，傳給 Prisma 的值為 `2026-10-27T00:00:00.000Z`，資料庫保存及還原後的日期均須為 `2026-10-27`。此例也是預期行為，不代表寫入路徑已驗證。

### 開發遷移與 shadow database

依 [Prisma shadow database 說明]，`migrate dev` 使用第二個暫存資料庫重播 Migration 與檢查結構差異。2026-10-22 工程師確認本案採預先建立的專用 shadow database，遷移帳號權限限制在目標開發庫與專用 shadow 庫所需的操作範圍。

專用 shadow database 會被 Prisma 重設，不得與開發、測試或正式業務資料庫共用。Development 的 config 已接上 `shadowDatabaseUrl`；程式接線不代表已建庫或授權。`migrate deploy` 不需要 shadow database。

以下為 2026-10-22 工程師確認的 **Development 配置**；名稱與帳號為已確認值，不含真實密碼。一般 Server 連線不因遷移需求改用 root 或遷移帳號。

| 用途 | 資料庫名稱 | 帳號 | 連線變數 |
| --- | --- | --- | --- |
| Server 應用連線 | `official_customer_service` | `official_customer_service` | `DATABASE_URL` |
| 開發遷移目標 | `official_customer_service` | `ocs_migrator` | `MIGRATION_DATABASE_URL` |
| 專用 shadow database | `official_customer_service_shadow` | `ocs_migrator` | `SHADOW_DATABASE_URL` |

- 本機連線端點為 `127.0.0.1:9997`。
- `ocs_migrator` 的權限僅限上述開發庫與專用 shadow 庫；具體清單與帳號限制見下節。
- 三個連線變數保存在工程師本機的 `apps/server/.env.development`，不得提交真實值。變數用途與必填範圍見 [環境設定]。
- Development 的 Prisma CLI 由 `apps/server/prisma.config.ts` 將 `datasource.url` 接到 `MIGRATION_DATABASE_URL`、`datasource.shadowDatabaseUrl` 接到 `SHADOW_DATABASE_URL`；Server 仍使用 `DATABASE_URL`。Test／Production 不因本決策新增這兩個變數的必填要求。

config 與環境範例已完成接線。每位工程師仍須在自己的開發環境完成建庫、帳號、授權與連線核對；建置 SQL、核對步驟及本機 B 任務的歷史結果見 [開發遷移帳號建置]。單一本機的成功紀錄不代表其他環境已建置。

### 開發遷移帳號的權限與憑證

工程師已確認：`ocs_migrator` 應在 `official_customer_service` 與 `official_customer_service_shadow` 兩個庫均授予以下權限；不表示實機已完成授權。

| 權限 | 用途與依據 |
| --- | --- |
| `CREATE`、`ALTER`、`DROP`、`INDEX`、`REFERENCES` | 表、索引與外鍵的結構變更及 shadow 重播；對齊 [Prisma shadow database 說明] 的 MySQL 結構權限 |
| `SELECT`、`INSERT`、`UPDATE`、`DELETE` | 本案選定的遷移紀錄與 Migration 資料搬移權限；不表示每支 Migration 都會使用全部權限 |

- 不授予 `ALL PRIVILEGES`、`ON *.*` 全域權限、其他庫的權限、角色或 `GRANT OPTION`。若帳號已存在，先核對既有授權，不直接疊加本清單。
- 資料庫層級的 `DROP` 亦可刪除該資料庫；此帳號只供開發遷移，Server 不使用此帳號。權限層級見 [MySQL GRANT 說明]。
- 帳號 Host 限制為 MySQL 實際看見的單一來源 IP，不使用 `%`。須由與 Prisma 相同的 Windows 連線路徑確認；Docker 轉送後的來源不直接假設為 `127.0.0.1` 或 `localhost`。Docker 網路變動導致來源改變時，重新核對後調整帳號 Host，不直接放寬範圍。帳號比對見 [MySQL 帳號 Host 說明]。
- 使用 `CREATE USER ... IDENTIFIED BY RANDOM PASSWORD` 由 MySQL 產生密碼，結果由工程師在本機接收並保存，不貼至聊天、文件或 Git。密碼經 URL 編碼後填入本機兩個遷移 URL；`DATABASE_URL` 保留原應用帳號。語法見 [MySQL CREATE USER 說明]。
- 建庫與授權由管理員執行，遷移帳號不取得管理員權限。資料庫名稱含 `_`，授權前須依實際 `partial_revokes` 值確認字面比對方式，避免授權到其他庫；SQL 範例與前置核對統一見 [開發遷移帳號建置]。

### 資料表字元集與定序

2026-10-22 工程師確認：本案資料表統一使用字元集 `utf8mb4`、定序 `utf8mb4_0900_ai_ci`，適用於初始及後續 Migration。

- 建立資料表的 SQL 必須明確維持 `DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`；不得只依資料庫預設值判斷資料表的定序。
- 後續 Migration 必須核對新增表及涉及文字欄位的定序設定，維持上述約定；工具產生的 SQL 若使用其他定序，須在套用前依 [Migration 定序與外鍵檢視要求] 處理，不直接接受工具預設。
- 套用後核對實際資料表與相關文字欄位；文件記錄或資料庫預設值相同，不代表表與欄位已符合規範。核對方式見 [Migration 定序與外鍵核對]。
- 例外：2026-11-05 工程師決定，`companies.binding_key` 欄位使用定序 `utf8mb4_bin`，讓資料庫區分只差大小寫的公司綁定憑證；`companies` 資料表與其他文字欄位仍維持上述定序，見 [`companies` schema][companies-schema]。

本決策不代表已變更任何環境的資料庫，也不授權直接轉換既有資料表；既有結構若不符，仍須另有 Migration 與本次操作授權。

### 初始 Migration 的外鍵參照行為

2026-10-22 工程師確認保留 [初始 Migration SQL] 的 15 個外鍵行為，逐一如下。這是目前 12 個 model 的初始結構決策，不是未來新增外鍵可直接套用的通則；後續異動仍須依對應已核准設計處理。

| 外鍵名稱 | 本表欄位 | 參照目標 | ON DELETE | ON UPDATE |
| --- | --- | --- | --- | --- |
| `login_records_user_id_fkey` | `login_records.user_id` | `users.id` | `SET NULL` | `CASCADE` |
| `project_equipments_project_id_fkey` | `project_equipments.project_id` | `projects.id` | `RESTRICT` | `CASCADE` |
| `project_members_project_id_fkey` | `project_members.project_id` | `projects.id` | `RESTRICT` | `CASCADE` |
| `project_members_user_id_fkey` | `project_members.user_id` | `users.id` | `RESTRICT` | `CASCADE` |
| `project_reports_project_id_fkey` | `project_reports.project_id` | `projects.id` | `RESTRICT` | `CASCADE` |
| `project_reports_equipment_id_fkey` | `project_reports.equipment_id` | `project_equipments.id` | `RESTRICT` | `CASCADE` |
| `project_reports_user_id_fkey` | `project_reports.user_id` | `users.id` | `RESTRICT` | `CASCADE` |
| `project_reports_accepter_id_fkey` | `project_reports.accepter_id` | `users.id` | `SET NULL` | `CASCADE` |
| `projects_company_id_fkey` | `projects.company_id` | `companies.id` | `RESTRICT` | `CASCADE` |
| `projects_manager_user_id_fkey` | `projects.manager_user_id` | `users.id` | `RESTRICT` | `CASCADE` |
| `refresh_tokens_user_id_fkey` | `refresh_tokens.user_id` | `users.id` | `RESTRICT` | `CASCADE` |
| `report_attachments_report_id_fkey` | `report_attachments.report_id` | `project_reports.id` | `RESTRICT` | `CASCADE` |
| `users_company_id_fkey` | `users.company_id` | `companies.id` | `SET NULL` | `CASCADE` |
| `users_role_id_fkey` | `users.role_id` | `roles.id` | `RESTRICT` | `CASCADE` |
| `vendor_tickets_report_id_fkey` | `vendor_tickets.report_id` | `project_reports.id` | `RESTRICT` | `CASCADE` |

合計 3 個 `ON DELETE SET NULL`、12 個 `ON DELETE RESTRICT`，全部為 `ON UPDATE CASCADE`。這些規則不取代各模組的刪除資格、停用流程或歷史資料保留規則，也不代表已套用 Migration。其他未決設計保留原狀。

### 資料表與欄位命名

| 層級 | 慣例 | 範例 |
| --- | --- | --- |
| 資料庫 table／column | `snake_case` | `users`、`create_id` |
| Prisma model | `PascalCase` | `User` |
| Prisma 欄位、Service／Type／參數 | `camelCase` | `createId`、`lineUserId` |
| DB 對應 | `@map`／`@@map` | `@map("create_id")`、`@@map("users")` |

後端取用的參數名、object 與 Type 的 key 一律為 camelCase；不得在應用層直接使用 snake_case 欄位名。專案級通用命名（非 DB／Prisma）仍見 `docs/project/conventions.md`（目前仍有 TODO）；資料庫與 Prisma 命名以本文件為準。

### 所有資料表的基礎四欄

專案內任何資料表都必須包含下列稽核欄位；新建表不得省略。各表的 `docs/schemas/<table>.md` 與 `prisma/models/<table>.prisma` 必須包含這四欄。

| DB 欄位 | Prisma 欄位 | 用途 | 型別與要求 |
| --- | --- | --- | --- |
| `create_id` | `createId` | 建立者識別 | `CHAR(36)`（Prisma：`String @db.Char(36)`）；語意對齊 [`users.id`](../../../docs/schemas/users.md)；不建立 FK；必填 |
| `create_time` | `createTime` | 建立時間 | `DateTime`；`@default(now())`；語意為本地時區當下時間（見下方時區策略） |
| `update_id` | `updateId` | 最後更新者識別 | 同 `create_id` 型別；不建立 FK；可為 `null` |
| `update_time` | `updateTime` | 最後更新時間 | `DateTime`；語意同本地時區；可為 `null` |

建立與更新語意：

- 第一次建立列：必須寫入 `createId`；`createTime` 由 `@default(now())`（或等價）填入；`updateId` 與 `updateTime` 必須為 `null`。
- `createId`／`updateId` 一般由 middleware 取得的 `user_id`（對應 `users.id`）寫入。無操作者屬罕見情境，改用專案約定的系統常數 UUID；常數名稱、值與維護處待實作時補上，本文件不臆造常數。
- 後續更新：寫入 `updateId`，並將 `updateTime` 設為當下本地時間。
- 禁止對 `updateTime` 使用 Prisma `@updatedAt`（該屬性會在建立時一併填值，違反「首次建立時 `update_time` 為 null」）。
- 時區策略：稽核欄位存進資料庫的時間語意依 [環境設定](../../../docs/project/environments.md)（`Asia/Taipei`、MySQL `time_zone='+08:00'`）；本文件不重列環境細節。不以 UTC 正規化為本專案稽核欄位慣例。
- `create_id`／`update_id` 僅存 UUID 字串，語意對齊 `users.id`，不綁定資料庫外鍵，不強制參考完整性。

```prisma
createId   String    @map("create_id") @db.Char(36)
createTime DateTime  @default(now()) @map("create_time")
updateId   String?   @map("update_id") @db.Char(36)
updateTime DateTime? @map("update_time")
```

本文件不定義查詢效能、索引策略、交易邊界或快取。各表索引與約束見對應 `docs/schemas/<table>.md`；快取不在本文件範圍。交易見 [交易規範](./transactions.md)。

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

- [ADR-0001：採用 Prisma 與 MySQL](../../../docs/decisions/ADR-0001-prisma-mysql.md)
- [資料表 Schema 說明](../../../docs/schemas/README.md)
- [Migration 規範](./migrations.md)
- [Migration Runbook](../../../docs/runbooks/migration.md)
- [環境設定](../../../docs/project/environments.md)
- [交易規範](./transactions.md)
- [後端架構](./architecture.md)
- [模組文件說明](../../../docs/modules/README.md)
- [Database 基礎設施說明](../src/infrastructure/database/README.md)
- [Prisma 7 設定說明]：Prisma 7 的 URL 放置位置與環境載入。
- [Prisma shadow database 說明]：開發遷移的暫存資料庫與權限要求。

[環境設定]: ../../../docs/project/environments.md
[ADR-0001]: ../../../docs/decisions/ADR-0001-prisma-mysql.md
[開發遷移帳號建置]: ../../../docs/runbooks/migration.md#本機開發shadow-庫與遷移帳號建置
[MySQL GRANT 說明]: https://dev.mysql.com/doc/refman/8.4/en/grant.html
[MySQL 帳號 Host 說明]: https://dev.mysql.com/doc/refman/8.4/en/account-names.html
[MySQL CREATE USER 說明]: https://dev.mysql.com/doc/refman/8.4/en/create-user.html
[Prisma 7 設定說明]: https://docs.prisma.io/docs/guides/upgrade-prisma-orm/v7
[Prisma shadow database 說明]: https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/shadow-database
[初始 Migration SQL]: ../prisma/migrations/20261022065022_init/migration.sql
[Migration 定序與外鍵檢視要求]: ./migrations.md#定序與外鍵的-sql-檢視要求
[Migration 定序與外鍵核對]: ../../../docs/runbooks/migration.md#定序與外鍵核對
[companies-schema]: ../../../docs/schemas/companies.md
[台北本地時間的日期轉換]: #台北本地時間的日期轉換
[Adapter 日期轉換的完整可行性]: #adapter-日期轉換的完整可行性
[專案資料表]: ../../../docs/schemas/projects.md
[Adapter 7.10 日期轉換原始碼]: https://github.com/prisma/prisma/blob/7.10.0/packages/adapter-mariadb/src/conversion.ts
