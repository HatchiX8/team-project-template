# 初始資料與第一位系統管理員操作手冊

> 說明新環境如何建立角色與內部公司，以及如何產生第一位系統管理員。
>
> **文件狀態：已核准。** 2026-11-04 依工程師決策整理，同日工程師核准。種子程式尚未實作，本文件的指令與 SQL 也尚未實際執行。

## 適用範圍

適用於完成資料庫 Migration 後的新環境，每個環境只需要做一次。

不適用：

- 建立資料表，見 [Migration 操作手冊][migration-runbook]。
- 之後的管理員指定：第一位系統管理員產生後，一律由 [orgMaintenance] 的畫面操作，不再直接修改資料庫。

## 名詞說明

| 名詞 | 說明 |
| --- | --- |
| 種子資料 | 系統運作前必須先存在的資料；本專案指五筆角色與內部公司 |
| `INTERNAL_COMPANY_ID` | 內部公司的固定 UUID：`786fcf4c-f659-4318-b242-62a7b3f65618`，見 [內部公司辨識][companies-internal] |
| `SYSTEM_ACTOR_ID` | 沒有操作者時寫入 `create_id`、`update_id` 的系統常數：`069b0d21-22c6-49ca-bf44-77547a4db621`，集中維護於 `apps/server/src/config/` |

## 執行種子資料

種子資料不會隨 Migration 自動執行。Migration 完成且已取得執行授權後，依環境執行下列指令。

開發環境，在 `apps/server` 執行：

```powershell
npx prisma db seed
```

正式站，沿用[部署規範]套用 Migration 的方式，在 Repository 根目錄以 Server 映像執行：

```powershell
docker compose --env-file apps/server/.env.production --env-file apps/web/.env.production -f docker-compose.prod.yml run --rm server npx prisma db seed
```

種子程式與它引用的程式都必須包含在 Server 映像內。目前 [Server Dockerfile][server-dockerfile] 的執行階段只複製 `src/config` 與編譯後的 `dist`，放在其他位置的程式要另外納入。

### 寫入內容

| 資料 | 內容 |
| --- | --- |
| 角色 | [`roles` schema][roles-schema] 列出的五筆 |
| 內部公司 | 欄位值見[內部公司種子資料][companies-seed] |
| `create_id` | `SYSTEM_ACTOR_ID` |

### 執行規則

- 必須可以重複執行：資料已存在就跳過，不覆蓋，所以不會更換 `binding_key`，也不會還原已修改的公司名稱。
- 內部公司的 `binding_key` 必須在每個環境執行時各自產生，不得寫進版控，各環境也不得共用。
- 執行結束時必須確認內部公司存在、`status` 為 `active`、`binding_key` 不是空值；不符合時以失敗結束。

## 產生第一位系統管理員

綁定內部公司只會得到 `handler` 角色，而指定角色與查看 Key 都需要系統管理員。新環境還沒有系統管理員時，由具資料庫權限的工程師依下列步驟處理。

只在系統裡沒有任何[可用 admin][org-terms] 時使用。

1. 確認資料庫時間是台北時間，因為後面的 SQL 以 `NOW()` 寫入時間：

   ```sql
   SELECT NOW();
   ```

2. 查詢內部公司的 Key。查詢結果不得貼到聊天、文件或 Git：

   ```sql
   SELECT binding_key
   FROM companies
   WHERE id = '786fcf4c-f659-4318-b242-62a7b3f65618'
     AND status = 'active';
   ```

3. 第一位管理員用這組 Key，在綁定頁 `/bind` 完成正常綁定。
4. 查詢該帳號的 `users.id`：

   ```sql
   SELECT id, name, role_id, status
   FROM users
   WHERE company_id = '786fcf4c-f659-4318-b242-62a7b3f65618'
   ORDER BY create_time DESC;
   ```

5. 把 `<users.id>` 換成上一步查到的值，**逐行**執行。角色與 refresh 撤銷必須全部成功或全部回滾：

   ```sql
   SET @admin_user_id = '<users.id>';

   START TRANSACTION;

   UPDATE users
   SET role_id = 'admin',
       update_id = '069b0d21-22c6-49ca-bf44-77547a4db621',
       update_time = NOW()
   WHERE id = @admin_user_id
     AND company_id = '786fcf4c-f659-4318-b242-62a7b3f65618'
     AND status = 'active';

   -- 必須回傳 1；不是 1 時執行 ROLLBACK 並停止
   SELECT ROW_COUNT() AS updated_users;

   UPDATE refresh_tokens
   SET revoked_at = NOW(),
       update_id = '069b0d21-22c6-49ca-bf44-77547a4db621',
       update_time = NOW()
   WHERE user_id = @admin_user_id
     AND revoked_at IS NULL;

   COMMIT;
   ```

6. 該帳號重新登入後，確認可以進入系統管理員的頁面。

改角色時撤銷 refresh 的規則，見 [lineAuth 流程：停用與角色變更時撤銷 refresh][lineauth-revoke]。

## 關聯文件

- [`companies` schema][companies-schema]：內部公司識別與種子資料欄位值。
- [`roles` schema][roles-schema]：角色資料。
- [bindingCredentials 資料規則][binding-key-format]：`binding_key` 格式與產生方式。
- [orgMaintenance 資料規則][org-terms]：可用 admin 的定義。
- [lineAuth 流程：停用與角色變更時撤銷 refresh][lineauth-revoke]：改角色時的 refresh 規則。
- [Migration 操作手冊][migration-runbook]：建立資料表。
- [部署規範]：正式站套用 Migration 的方式。

[migration-runbook]: ./migration.md
[部署規範]: ../project/deployment.md
[server-dockerfile]: ../../apps/server/Dockerfile
[orgMaintenance]: ../modules/orgMaintenance/overview.md
[org-terms]: ../modules/orgMaintenance/data-rules.md#名詞
[lineauth-revoke]: ../modules/lineAuth/flows.md#停用與角色變更時撤銷-refresh
[binding-key-format]: ../modules/bindingCredentials/data-rules.md#binding_key-格式與產生方式
[roles-schema]: ../schemas/roles.md
[companies-schema]: ../schemas/companies.md
[companies-internal]: ../schemas/companies.md#內部公司辨識
[companies-seed]: ../schemas/companies.md#內部公司種子資料
