# Modules 規則

**文件狀態：草稿。** 依本輪已確認的後端清洗決策更新，待核准；既有未決事項維持未決。

本文件依 `module-template` 整理，作為後端模組開發的共用規範。新模組應依此結構實作。

## 概述

每個商業功能獨立為一個模組資料夾。請求處理順序為：

`route → controller → service → repository`

模組相關型別統一定義於 `*.types.ts`。

---

## 目錄結構

```text
modules/
├─ index.ts                 # 轉 export 各模組 route 與授權 middleware，供 app.ts 引用
├─ README.md                # 本規則
└─ module-template/         # 範例模組（可複製後改名使用）
   ├─ template.route.ts
   ├─ template.controller.ts
   ├─ template.service.ts
   ├─ template.repository.ts
   └─ template.types.ts
```

- 一個商業功能對應一個資料夾，例如 `users/`、`orders/`。
- 檔名採「模組名 + 層級」命名，例如 `users.route.ts`。
- `module-template` 僅作範本；正式功能請建立新資料夾，勿直接在範本上累積業務邏輯。

---

## 分層責任

| 檔案 | 職責 | 限制 |
|---|---|---|
| `*.route.ts` | 定義 URL、HTTP method、可使用的角色，並對應至 controller | 不處理參數檢查、商業邏輯、資料存取 |
| `*.controller.ts` | 參數與型別檢查，呼叫 service，回傳 HTTP 回應 | 不實作商業規則，不直接呼叫 repository |
| `*.service.ts` | 商業邏輯；需存取資料時呼叫 repository | 不使用 Express `req` / `res` |
| `*.repository.ts` | 資料存取（DB / SQL） | 不實作商業判斷，不處理 HTTP |
| `*.types.ts` | 模組內共用型別 | 型別不得散落於其他檔案 |

---

## 路由掛載方式

1. 模組 `*.route.ts` 結尾須：`export default routes`
2. `modules/index.ts` 僅負責轉 export，不在此使用 `app.use` 掛載路徑
3. 實際路徑掛載於 `app.ts`

以下為新專案明確啟用範例時的掛載示意；目前 app.ts 與 modules/index.ts 均未登錄 module-template。範例不自動對外提供 API：

```ts
// modules/index.ts
export { default as templateRoutes } from "@/modules/module-template/template.route.js";

// app.ts
import { templateRoutes } from "@/modules/index.js";
app.use("/api/templates", templateRoutes);
```

新增模組時：於 `index.ts` 增加 export，並於 `app.ts` 掛載對應路徑；業務 API 另須依「權限檢查」掛載 middleware。

---

## 權限檢查

業務 API 依序做三層檢查，每一層擋不同的問題：

| 順序 | 檢查內容 | 位置 | 不通過時 |
|---|---|---|---|
| 1 | 短期票是否有效、帳號是否可登入 | `app.ts` 掛 `requireAuth` | 401 `UNAUTHORIZED`，或 403 帳號狀態錯誤碼 |
| 2 | 這個角色能不能用這支 API | `*.route.ts` 掛 `requireRole` | 403 `FORBIDDEN` |
| 3 | 這個人能不能操作這筆資料 | `*.service.ts` | 依該模組的 API Contract |

下列路徑與角色僅為示意，實際內容依各模組文件：

```ts
// app.ts
import { requireAuth, xxxRoutes } from "@/modules/index.js";

app.use("/api/xxx", requireAuth, xxxRoutes);

// xxx.route.ts
import { requireRole } from "@/middlewares/require-role.js";

routes.get("/", requireRole("admin"), controller.list);

// xxx.controller.ts：service 不使用 Express，由 controller 取出操作者後傳入
// response.locals.auth 的型別已在 src/types/express.d.ts 宣告，不需轉型
const { userId, roleId } = response.locals.auth;
const result = await service.list({ userId, roleId });
```

- 受保護 API 掛 requireAuth，再掛 requireRole；本範本不提供 /api/auth 或登入／換票端點，授權見 [通用授權][lineauth-middleware]。
- `requireRole` 必須掛在 `requireAuth` 之後；順序錯誤時回 500，不會放行。
- `requireRole` 是共用 middleware，`*.route.ts` 必須從 `@/middlewares/require-role.js` 引入，不從其他模組或 `modules/index.ts` 引入。
- 可使用的角色依該模組的 `permissions.md`；角色 ID 見 [`roles` schema][roles-schema]，新增角色時須同步 `src/types/index.ts` 的 `RoleId`。
- `requireRole` 只判斷角色。需要限制資料範圍時，例如操作者只能存取自己擁有的資料，必須另在 service 判斷。
- 操作者身分必須取自 `response.locals.auth`，禁止從 `params`、`query` 或 `body` 讀取；角色以資料庫當下的值為準。

---

## 實作約定

### controller

- 參數檢查處先保留註解：`// 檢驗參數的邏輯`
- 呼叫 service 的結果須先賦值再回傳：

```ts
const result = await service.xxx(...);
sendSuccess(response, result); // 使用 shared/http-response 的共用外層
```

- 使用 `try/catch` 處理錯誤，失敗時呼叫 `next(error)`
- 避免過度抽象的共用 wrapper（例如另包一層 `run()`）

### service

- 每個函式各自使用 `try/catch`，不另抽共用錯誤處理函式
- 資料存取透過 repository
- 不直接使用 Express request / response

### repository

- 僅負責資料存取
- 現行範例以記憶體模擬；接入正式資料庫時，主要修改此層

### types

- 請求 body、實體等型別統一放在 `*.types.ts`

---

## 新增模組步驟

1. 複製 `module-template`，調整資料夾與檔名
2. 實作 route / controller / service / repository / types
3. 於 `modules/index.ts` 轉 export
4. 於 `app.ts` 掛載 API 路徑；業務 API 依「權限檢查」掛載 `requireAuth` 與 `requireRole`

---

## 檢查清單

- [ ] 具備 route、controller、service、repository、types
- [ ] route 使用 `export default routes`
- [ ] `modules/index.ts` 僅轉 export，未掛載路徑
- [ ] 路徑掛載於 `app.ts`
- [ ] 業務 API 已掛 `requireAuth`；限定角色的路由已掛 `requireRole`
- [ ] 需要限制資料範圍的操作已在 service 判斷
- [ ] controller 不直接存取資料庫
- [ ] service 不使用 `req` / `res`
- [ ] repository 不含商業邏輯
- [ ] 型別集中於 types

[lineauth-middleware]: ../../../../docs/modules/access-auth/overview.md
[roles-schema]: ../../../../docs/schemas/roles.md

## 模組 OpenAPI 描述

各模組以 <prefix>.openapi.ts 匯出 OpenApiModule，集中定義自己的 paths；引用本模組 schema／types 與 shared/openapi 工具，不引用其他模組、route、service 或資料庫。人員管理範例見 [人員描述]；可複製 [描述範本]。

新增後在 [產生器] 明確 import 並加入 modules 陣列，再執行 npm run openapi:generate。此操作只註冊文件，不掛載 Express 路由；範本不自動發布。完整操作及限制見 [OpenAPI 說明]。

[人員描述]: ./orgMaintenance/maintenance.openapi.ts
[描述範本]: ./module-template/template.openapi.ts
[產生器]: ../scripts/generate-openapi.ts
[OpenAPI 說明]: ../../../../openapi/README.md

## 範本與驗證 Schema 現況

module-template 保留完整分層及記憶體 CRUD 供複製，未預設掛載 /api/templates，也未登錄正式 OpenAPI。記憶體資料不持久化、不跨程序共用；範例不代表正式業務契約，接入前須依新功能規格調整驗證、資料存取及授權。

人員管理專用驗證位於 orgMaintenance/maintenance.schemas.ts，由該模組 Controller、Types 與 OpenAPI 描述使用；shared/ 只保留通用工具，不維護人員欄位或角色規則。
