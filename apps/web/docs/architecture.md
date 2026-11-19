# 前端架構

> 說明 `apps/web` 的資料夾責任、檔案放置原則與目錄間的引用方向，讓前端程式依相同結構組織。
>
**文件狀態：草稿。** 2026-11-19 依已確認的 Web 清洗決策整理，待核准；既有未決事項維持未決。

## 適用範圍

適用於 `apps/web/src` 下的所有程式。系統整體組成與技術選用見[系統架構]；元件、路由、狀態、語系與測試的細部規則見[關聯文件]。

## 資料夾責任

```text
src/
├─ app/          # App Router、Layout、Page，以及只供單一 Page 使用的頁面區塊與 Redux 定義
├─ components/   # 不含商業語意的基礎 UI 元件與版面元件
├─ features/     # 被 2 個以上 Page 共用的區塊，依功能分資料夾
├─ lib/          # 不含商業語意的共用技術能力
├─ config/       # 應用程式執行設定、語系檔（locales/），以及例外允許的對照表
├─ store/        # 全站 Redux Store、跨 Page 或 Feature 共用的狀態，以及離開路由區段後仍須保留的狀態
└─ types/        # 跨 Feature 共用型別
```

### 頁面區塊

Page 會拆分成多個區塊。只被一個 Page 使用的區塊，放在該 Page 路由資料夾下的 `_block` 資料夾，與 `page.tsx`、`layout.tsx` 等路由檔案分開；Next.js 不會將 `_` 開頭的資料夾視為網址。

每個區塊各建一個資料夾，內部比照 `features/module-template` 的結構：

```text
app/<route>/
├─ page.tsx
└─ _block/
   └─ <blockName>/
      ├─ api/          # 本區塊呼叫 API 的函式與 Request／Response 型別
      ├─ comps/        # 本區塊的元件
      └─ index.tsx     # 本區塊提供給 page.tsx 使用的內容
```

### Feature 內部結構

Feature 依功能建立資料夾，不依 `docs/modules` 的模組劃分；每個 Feature 依 `features/module-template` 的結構建立：

```text
features/<featureName>/
├─ api/          # 呼叫 API 的函式與 Request／Response 型別
├─ comps/        # 只屬於本 Feature 的元件
└─ index.tsx     # 本 Feature 對外公開的內容
```

Feature 內不放 Redux 定義，Feature 需要的 Redux 狀態依[Redux 定義位置]放置。

## 檔案放置原則

| 情況                                                  | 放置位置                                                                                                               |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 區塊只被 1 個 Page 使用                               | 該 Page 路由資料夾下的 `_block/<blockName>`                                                                            |
| 區塊被 2 個以上 Page 使用                             | `features`，依區塊本身的功能建立資料夾，不論使用的 Page 屬於哪個模組                                                   |
| Button、Input、Dialog、Table 等不含商業語意的基礎元件 | `components/common`                                                                                                    |
| Header、Sidebar 等跨頁面使用的版面                    | `components/layout`                                                                                                    |
| 2 個以上 Feature 需要相同的畫面                       | 拆成不含商業語意的元件放在 `components/common`，商業對照放在 `src/config`，見[Feature 之間的引用] |

- 含商業語意的區塊禁止放入 `components`；即使被多個 Page 使用，也放在 `features`。
- 原本只被 1 個 Page 使用的區塊，第 2 個 Page 也需要使用時，必須移到 `features`。
- `lib` 禁止建立集中所有功能的 `utils.ts` 或 `helpers.ts`，應依責任拆分檔案。

### Redux 定義位置

哪些狀態需要放進 Redux，見[前端狀態管理]；需要放進 Redux 時，定義依下表放置：

| 情況                                                                         | 放置位置                        |
| ---------------------------------------------------------------------------- | ------------------------------- |
| 多個 Page 或 Feature 共用的狀態                                              | `src/store`                     |
| 需要保存在瀏覽器，離開路由區段後仍須保留的狀態，例如列表篩選條件             | `src/store`                     |
| 其他只屬於單一 Page 的狀態，包含該 Page 使用的 Feature 所需狀態              | 該 Page 路由資料夾下的 `_store` |

```text
app/<route>/
├─ page.tsx
├─ _block/
└─ _store/       # 本 Page 的 Redux 定義
```

- Feature 內禁止放 Redux 定義；Page 引用 Feature，因此 Feature 只在單一 Page 使用的狀態由該 Page 定義。
- Feature 禁止直接讀寫 Page 的 `_store`；由 Page 或頁面區塊讀取後，透過 props 將資料與更新函式傳給 Feature。同一個 Feature 用在不同 Page 時，各 Page 傳入自己的狀態。
- `src/store` 引用各 Page 的 `_store`，在網站啟動時組成全站的 Redux Store；新增 Page 的 `_store` 時，必須同步加入 `src/store`。

### 離開頁面時重設狀態

- 離開 Page 所在的路由區段時，必須將該 Page 的 `_store` 狀態重設為初始值；`src/store` 的狀態不重設。路由區段指放置 `_store` 的路由資料夾及其下的子路由。
- 例如 `app/items/_store` 的狀態，在 `/items` 與 `/items/123` 之間切換時保留，前往 `/categories` 時重設。
- 重設由該路由資料夾的 `layout.tsx` 在卸載時執行；Next.js 在同一區段內切換子路由時不會卸載該 `layout.tsx`。
- 重新整理頁面時，由 `redux-persist` 還原有交給它保存的狀態；`_store` 重設後，保存在瀏覽器的內容也一併回到初始值。
- 各種狀態在重新整理與離開路由區段後的結果，見[前端狀態管理：狀態放置位置][前端狀態管理]。

## 引用方向

引用只能由上往下：

```text
app → features → components / lib / config / store / types
```

- `components`、`lib`、`config`、`types` 禁止引用 `features` 與 `app`。
- `features` 禁止引用 `app`。
- 共用目錄不得包含任何特定商業功能的邏輯；例如 `components/common` 的 Button 不得知道項目的存在。

### Feature 之間的引用

Feature 之間禁止互相引用，包含對方的 `index.tsx` 與內部檔案，讓修改一個 Feature 不會影響其他 Feature。

- 2 個以上 Feature 需要相同的畫面時，拆成不含商業語意的最小元件放在 `components/common`；元件不呼叫 API，只透過 props 接收資料。
- 元件需要的資料由使用它的 Feature 在自己的 `api/` 取得後傳入；多個 Feature 呼叫相同 API 時，各自撰寫呼叫函式。
- 共用畫面含商業對照時，對照表放在 `src/config`，各 Feature 讀取對照後傳入元件。例如項目狀態標籤：外觀做成 `components/common` 的標籤元件，只接收顏色與文字；「項目狀態對應的顏色與文字」放在 `config/itemStatus.ts`。
- 例如共用區塊的分類下拉選單：下拉選單做成 `components/common` 的元件，只接收選項資料；「取得分類清單」由使用該下拉選單的 Feature 在自己的 `api/` 呼叫。

### 例外

- `src/store` 可以引用 `app/<route>/_store` 的 Redux 定義，用來組成全站的 Redux Store；`store` 仍禁止引用 `app` 的其他檔案，其他目錄也不適用此例外。全站只有一個 Redux Store，由 `src/store` 在啟動時組合，能讓 `redux-persist` 在還原資料時找到每個 Page 的狀態。
- 依角色決定選單項目的對照表（哪個角色看得到哪些選單）放在 `src/config`，例如 `config/menu.ts`；這是共用目錄不放商業邏輯的例外，讓所有角色的可見選單集中在一個檔案檢查。
- 多個 Feature 共用畫面所需的商業對照表放在 `src/config`，例如 `config/itemStatus.ts`；這是共用目錄不放商業邏輯的例外，讓對照只維護一份。

## 關聯文件

- [系統架構]：系統組成與技術選用
- [前端元件規範]
- [前端路由]
- [前端狀態管理][前端狀態管理-1]
- [前端語系]
- [前端測試]

[系統架構]: ../../../docs/project/architecture.md
[關聯文件]: #關聯文件
[Redux 定義位置]: #redux-定義位置
[Feature 之間的引用]: #feature-之間的引用
[前端狀態管理]: ./state-management.md#狀態放置位置
[前端元件規範]: ./components.md
[前端路由]: ./routing.md
[前端狀態管理-1]: ./state-management.md
[前端語系]: ./localization.md
[前端測試]: ./testing.md
