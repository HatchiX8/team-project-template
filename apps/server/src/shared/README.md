# 後端共用能力

**文件狀態：草稿。** 依本輪已確認的後端清洗決策更新，待核准；既有未決事項維持未決。

放置確實跨多個模組共用的錯誤型別、基礎介面與技術工具。

不得將尚未確認責任的程式碼直接放入 Shared。

## API 回應

Controller 透過 [http-response.ts] 的函式回傳統一外層；格式與狀態碼的正式約定見 [共用規範]。

```typescript
import { sendSuccess, sendFailure } from "@/shared/http-response.js";

// response 為 Express Response；以下為不同操作的獨立用法。
sendSuccess(response, { id: "example" }); // 預設 200
sendSuccess(response, { id: "example" }, 201); // 新增成功
sendSuccess(response, null); // 無資料的成功回應
sendFailure(response, 400, "INVALID_REQUEST", "請求資料格式錯誤");
```

- `sendSuccess(response, data, status?)` 支援 200、201，回傳 `{ success: true, data }`。
- `sendFailure(response, status, code, message)` 支援 400、401、403、404、429、500，回傳 `{ success: false, error: { code, message } }`；呼叫端須提供錯誤碼與訊息。
- 函式只負責送出回應，不負責驗證資料、登入、授權或限流。

## ApplicationError

功能端可拋出 [ApplicationError][application-error.ts]，由 [全域錯誤處理][error-handler.ts] 轉為 HTTP 回應。Service 不需要操作 Express Response。

| `kind` | HTTP 狀態碼 | 錯誤碼 | 訊息來源 |
|---|---|---|---|
| `invalid-input` | 400 | `INVALID_REQUEST` | 呼叫端必填 |
| `not-found` | 404 | `NOT_FOUND` | 呼叫端必填 |
| `unauthorized` | 401 | `UNAUTHORIZED` | 可省略，使用共用預設訊息 |
| `forbidden` | 403 | `FORBIDDEN` | 可省略，使用共用預設訊息 |
| `too-many-requests` | 429 | `TOO_MANY_REQUESTS` | 可省略，使用共用預設訊息 |

預設訊息見 [共用錯誤碼與預設訊息]；以下各行代表不同情境，應擇一使用：

```typescript
import { ApplicationError } from "@/shared/application-error.js";

throw new ApplicationError("invalid-input", "資料識別碼格式錯誤");
throw new ApplicationError("not-found", "找不到資料");
throw new ApplicationError("unauthorized");
throw new ApplicationError("forbidden");
throw new ApplicationError("too-many-requests");
```

建構子的第二個參數是對外訊息；三種具有預設訊息的分類也可傳入自訂訊息。不要傳入 stack、Token、連線設定或底層例外原文，因為全域錯誤處理會將此訊息回傳給前端。

## 請求資料驗證

Controller 使用 [request-validation.ts] 的 `parseRequestData(schema, input)` 驗證 `params`、`query` 或 `body`。函式回傳 Promise，呼叫時須使用 `await`；欄位規則與 schema 由各模組定義，正式約定見 [後端請求資料驗證]。

以下為整合示意，不代表已替現有 API 新增欄位規則：

```typescript
// 模組 schema：此例明確拒絕未知欄位，不做 trim 或型別轉換。
import { z } from "zod";

export const createBodySchema = z.strictObject({
  name: z.string().min(1),
});
```

在 Controller 既有的 `try/catch` 內呼叫，失敗時沿用 `next(error)` 傳遞：

```typescript
import { parseRequestData } from "@/shared/request-validation.js";

// createBodySchema 從所屬模組匯入；service 為該模組的 Service。
const body = await parseRequestData(createBodySchema, request.body);
const result = await service.createItem(body);
sendSuccess(response, result, 201);
```

- 同一函式也可接收 `request.params` 或 `request.query`，搭配該 API 的 schema 使用。
- 回傳型別依 schema 的解析結果推導；後續使用回傳值，不把原始 Request 資料當成已驗證資料。
- 函式不覆寫 Request，也不自行加入 `trim`、數字轉換或未知欄位政策；這些行為由 schema 明確指定。
- 支援同步及非同步 schema。一般驗證不通過時拋出 `ApplicationError("invalid-input", "請求資料格式錯誤")`，交由全域處理回傳 400／`INVALID_REQUEST`，不回傳 Zod 錯誤細節。
- schema 的 refinement／transform 若拋出未預期例外，會繼續向外傳遞，不會被包成 400；可預期的驗證失敗應透過 schema 的驗證結果表達。
- 目前只提供共用函式，不新增路由驗證 middleware，也未遷移現有模組的手動驗證。

## 分頁工具

[pagination.ts] 提供 `parsePagination(query)` 與 `createPaginatedData(items, total, pagination)`；正式參數與回應規則見 [分頁規範]。

Controller 在既有 `try/catch` 中解析 Query，再交給 Service；以下為整合示意，尚未替現有 API 接入：

```typescript
import {
  createPaginatedData,
  parsePagination,
} from "@/shared/pagination.js";
import { sendSuccess } from "@/shared/http-response.js";

const pagination = await parsePagination(request.query);
// Service 將 skip、take 傳入 Repository，取得當頁資料與符合條件的總筆數。
const { items, total } = await service.listItems(pagination);
sendSuccess(response, createPaginatedData(items, total, pagination));
```

- `parsePagination` 回傳 `{ page, pageSize, skip, take }`，預設第 1 頁、每頁 10 筆；有效的 `pageSize` 超過 100 時以 100 計。
- 此入口接收原始 Query：有提供的值必須是半形數字組成的正整數字串，允許前導零。不自動 trim，不接受數值型別、空字串、小數、符號、陣列、物件或超出安全整數的值；偏移量溢位也會拒絕。
- 驗證不通過時，沿用共用驗證函式的 400／`INVALID_REQUEST` 與「請求資料格式錯誤」。
- 只解析 `page`、`pageSize`，其他篩選條件須由模組 schema 驗證；不改寫原始 Query，也不把其他條件傳給資料庫。
- Repository 使用 `skip`、`take` 查詢，並提供穩定排序；查詢當頁資料與 `total` 須採相同篩選及權限範圍。工具本身不查資料庫。
- `createPaginatedData` 只組裝 `{ items, total, page, pageSize }`，不重新驗證資料、不切割陣列、不重新計算總筆數，也不調整頁碼；傳入的分頁參數應來自解析結果。
- 有效頁碼超出資料範圍時，Repository 提供空 `items`，仍以 HTTP 200 回傳實際 `total` 與請求頁碼。
- `Pagination` 是查詢參數型別，`PaginatedData<T>` 是回應資料型別；不包含成功回應外層，由 `sendSuccess` 包裝。

## 全域錯誤處理邊界

- `ApplicationError` 依上述分類回應；它只表達錯誤，不執行登入驗證、權限檢查或限流。
- 無效 JSON 與 JSON 內容過大回傳 400／`INVALID_REQUEST`。
- 未預期例外回傳 500／`INTERNAL_SERVER_ERROR` 與通用訊息，不回傳原始錯誤內容。
- 回應標頭已送出時，錯誤交由 `next(error)` 繼續處理。
- `apiNotFound` 處理未匹配的 API，回傳 404／`NOT_FOUND`。

## 關聯文件與實作

- [共用規範]：API 外層、HTTP 狀態與錯誤碼的正式來源。
- [http-response.ts]：成功與失敗回應函式。
- [application-error.ts]：可預期錯誤分類與預設訊息。
- [error-handler.ts]：全域錯誤與未匹配 API 處理。
- [request-validation.ts]：Controller 共用的 schema 驗證函式。
- [pagination.ts]：共用分頁參數解析與結果組裝。

[共用規範]: ../../../../docs/project/conventions.md
[共用錯誤碼與預設訊息]: ../../../../docs/project/conventions.md#共用錯誤碼與預設訊息
[http-response.ts]: ./http-response.ts
[application-error.ts]: ./application-error.ts
[error-handler.ts]: ../middlewares/error-handler.ts
[request-validation.ts]: ./request-validation.ts
[後端請求資料驗證]: ../../../../docs/project/conventions.md#後端請求資料驗證
[pagination.ts]: ./pagination.ts
[分頁規範]: ../../../../docs/project/conventions.md#分頁
