# Redis 共用連線層

> 說明模組如何使用同一個 Redis Client、執行有等待期限的指令，以及依用途處理失敗。
>
**文件狀態：草稿。** 依本輪已確認的後端清洗決策更新，待核准；既有未決事項維持未決。

## 適用範圍

適用於 `apps/server` 呼叫 Redis 的 infrastructure 與未來模組使用端。這個目錄提供連線與指令執行能力，不負責登入、權限判斷、限流門檻或業務快取策略。

## 這個目錄做什麼

| 檔案 | 用途 |
| --- | --- |
| [client.ts][client-source] | 建立單一共用 Client、啟動 PING、指令等待與額度管理、斷線重連、關閉清理 |
| [errors.ts][errors-source] | 定義 `RedisError` 與安全錯誤代碼，辨識不應繼續重試的認證／權限及部分 TLS 錯誤 |
| [本 README][readme] | 說明模組的常用呼叫方式與限制 |

目前 Redis 未接入預設 Server 啟停，須由新專案需要時另行啟用。直接關聯的兩個入口不在本目錄：[config/redis.ts][config-source] 負責從環境載入並檢查 `REDIS_URL`；[src/index.ts][entry-source] 負責程序啟動與停止順序。

## Client 如何共用

- `getRedisClient()` 延遲建立並回傳目前程序共用的 Client，多次取得會使用同一個物件。取得物件不會自動連線，必須先由程序入口完成 `connectRedis()` 驗證。
- 這是「同一個 Node.js 程序」的共用；啟動第二個 Server 程序會有另一個 Client。共用 Client 不代表共用快取查詢結果、共用交易或自動完成權限檢查。
- 一般模組使用 `executeRedisCommand((client) => client.指令(...))`。callback 收到的是附帶此次 AbortSignal 的代理，仍使用同一個底層 Client 與連線，不需自行呼叫 `getRedisClient()`。
- 每次 callback 應完成一個 Redis 操作並回傳其 Promise。資料驗證、MySQL 查詢與其他業務流程在 callback 外處理，避免一併套用 Redis 等待期限與錯誤轉換。
- Client 未驗證完成、重連中或關閉中時，共用指令入口會拒絕操作；成功取得 Client 物件或看到底層 socket 開啟，不保證當下可以執行操作。
- 指令逾時後，底層尚未完成的操作仍占待處理額度。逾時不代表取消遠端操作，也不代表可以安全重送。

### 為什麼模組不能自己連線或關閉

`connectRedis()`、`disconnectRedis()` 由程序入口管理。若每個模組自己建立 Client，會增加連線、監聽器與重連計時器，也會失去一致的啟動驗證與關閉期限；若在單一請求結束時關閉共用 Client，其他同時執行的請求也會受影響。

模組不得自行 `createClient()`、`connect()`、`close()`、`destroy()` 或呼叫共用生命週期函式。`getRedisClient()` 回傳的是底層物件，直接呼叫它的指令會繞過 `executeRedisCommand()` 的完整保護；一般模組應使用下列共用指令入口。

## 實用範例

以下範例假設使用端已明確啟用 Redis 並完成 connectRedis 驗證，示範的是可採用的呼叫方式；本文件工作未執行任何範例。模組資料與快取需求須先確認，範例不授權直接替現有業務加入快取。

### 確認 Redis 可以回應

適用於需要檢查 Redis 回應的整合或診斷呼叫。這不是新增 HTTP 健康檢查 API，也不取代程序入口的啟動驗證。

```typescript
import { executeRedisCommand } from "@/infrastructure/redis/client.js";

export async function verifyRedisReply(): Promise<boolean> {
  const reply = await executeRedisCommand((client) => client.ping());
  return reply === "PONG";
}
```

### 讀取可以回源的文字快取

適用於模組已決定「快取不可用時改查 MySQL」的純查詢情境。`key` 須由使用端依已確認的資料範圍與 Key 規則建立；只有這類可選快取可將 Redis 指令失敗當成未取得快取，授權、限流或快取失效操作不得直接沿用此處理。

```typescript
import { executeRedisCommand } from "@/infrastructure/redis/client.js";
import { RedisError } from "@/infrastructure/redis/errors.js";

export async function readOptionalTextCache(
  key: string,
): Promise<string | null> {
  try {
    return await executeRedisCommand((client) => client.get(key));
  } catch (error) {
    if (error instanceof RedisError) return null;
    throw error;
  }
}
```

回傳 `null` 時，呼叫端再依既有模組流程查詢 MySQL。快取命中不代表資料可見範圍已驗證，不能省略權限檢查。若保存 JSON，讀取後須作執行期內容檢查，不能直接以型別斷言視為可信資料。

### 寫入帶期限的文字快取

適用於模組已確認可快取資料與 TTL 的情境。範例將期限作為參數，不替任何模組指定固定秒數；資料與有效期限在同一個 `SET` 操作設定。

```typescript
import { executeRedisCommand } from "@/infrastructure/redis/client.js";

export async function writeTextCache(
  key: string,
  value: string,
  ttlSeconds: number,
): Promise<void> {
  if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
    throw new RangeError("快取有效期限必須是正整數秒數");
  }
  await executeRedisCommand((client) =>
    client.set(key, value, {
      expiration: { type: "EX", value: ttlSeconds },
    }),
  );
}
```

寫入失敗會回報給呼叫端。可選快取填入失敗不改變已成功的業務結果，但快取刪除／失效失敗須依模組規則處理；不得以本範例宣稱資料已同步，也不得在逾時後自動重送寫入。Key、TTL 與敏感資料限制依 [Redis 規範][redis-docs]。

## 錯誤怎麼處理

將取得 Client 與 `await executeRedisCommand()` 都放在需要處理錯誤的 `try` 範圍內。環境缺漏或 URL 格式錯誤可能同步拋出一般 `Error`；操作錯誤則由 [errors.ts][errors-source] 提供下列安全代碼，不應假設所有失敗都是同一種 `RedisError`。

| `RedisError.code` | 現有實作的意義 |
| --- | --- |
| `REDIS_UNAVAILABLE` | 尚未完成驗證、重連／關閉中，或連線已因永久性錯誤停止恢復 |
| `REDIS_COMMAND_TIMEOUT` | 呼叫端等待達期限，結果無法及時確認；不保證遠端未執行 |
| `REDIS_QUEUE_FULL` | 共用指令執行函式的待處理操作額度已滿 |
| `REDIS_COMMAND_FAILED` | callback／底層指令失敗，原始錯誤已轉成安全訊息；不代表底層一定沒執行 |
| `REDIS_STARTUP_FAILED` | 連線或 PING 驗證失敗；初次啟動不自動反覆重試 |
| `REDIS_CLOSE_FAILED` | 未能在正常關閉期限內完成，已嘗試強制清理；不能當作正常關閉成功 |

目前套件自身的指令佇列也有上限；其拒絕若發生在 callback 內，會轉成 `REDIS_COMMAND_FAILED`，不保證所有滿載情況都回 `REDIS_QUEUE_FULL`。底層錯誤不保存在 `cause`，也不直接回傳原始 URL、指令內容或資料。

一般模組以 `error instanceof RedisError` 與 `error.code` 判斷可處理的情況，其餘錯誤繼續交由既有錯誤流程處理。本範本移除舊限流及超限落庫規則，未來使用端的 HTTP 映射與快取回源政策另依 [Redis 規範][redis-docs] 與模組規範；這個目錄不操作 Express 回應，也尚未實作限流 Middleware。

## 生命週期與使用限制

程序入口已接入設定檢查、MySQL 驗證、Redis 連線與 PING，全部成功後才監聽 HTTP。關閉時先停止接收請求並收尾，再釋放 Redis 與 MySQL 資源；並行啟動／關閉共用進行中的流程。重連由共用層排程，模組不新增自己的重試計時器。

阻塞指令、Pub/Sub、`WATCH` 交易及會更改共用連線狀態的操作不直接加入一般模組，若有需求須另行規劃專用連線。不要將這個目錄當成 Redis Session、工作佇列或已完成的限流機制。

`REDIS_URL` 依共用環境載入器讀取；目前解析器限定 Development DB `0`、Test DB `1`，Production 依 URL，且不接受 URL 查詢參數與 fragment。憑證與實際環境值不提交至版本庫，設定細節以 [環境規範][environment-docs] 及 [Redis 規範][redis-docs] 為準。

## 完成與驗證的界線

共用連線層已實作，前次 Developer 工作已完成 lint、typecheck、build，以及 PING、逾時、重連與關閉的手動驗證；詳細範圍見 [規範中的實作現況][implementation-status]。這些結果不代表完整 Server 啟停、隊友全新環境、Test／Production、TLS／ACL、業務資料讀寫或限流已驗收。

本 README 本輪僅核對文字、原始碼與引用，沒有重新執行範例、品質命令或服務連線。限流原子計數、Key、TTL 與落庫串接仍待確認；業務快取依各模組開發需求決定，不在共用 Client 完成時自動啟用。

## 關聯文件

- [Redis 規範][redis-docs]：連線、逾時、重連、關閉及 Key／TTL 的主要規則。
- [實作現況與驗證範圍][implementation-status]：已實作、既有驗證與未驗收項目。
- [環境規範][environment-docs]：Server 環境載入與連線變數。
- [Server 啟動入口][entry-source]：程序生命週期的實際組裝位置。

[client-source]: ./client.ts
[errors-source]: ./errors.ts
[readme]: ./README.md
[config-source]: ../../config/redis.ts
[entry-source]: ../../index.ts
[redis-docs]: ../../../docs/redis.md
[implementation-status]: ../../../docs/redis.md#實作現況與驗證範圍
[environment-docs]: ../../../../../docs/project/environments.md
