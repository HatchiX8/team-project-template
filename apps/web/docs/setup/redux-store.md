# 前端 Redux 基礎接線

> 說明 Web 的 Store 建立方式、Provider 掛載位置與 Typed Hooks，供後續功能依既有規範接入狀態。
>
> **文件狀態：已核准。**

## 適用範圍

適用於 `apps/web/src/store` 與 Root Layout 的 Provider 接線。狀態放置與路由區段重設規則以[前端架構]及[前端狀態管理]為準，本文件記錄目前基礎實作。

## 檔案責任

| 檔案 | 責任 |
| --- | --- |
| `src/store/store.ts` | `makeStore()` 建立 Store，並推導 `AppStore`、`RootState`、`AppDispatch` |
| `src/store/provider.tsx` | Client Component，為本次掛載建立並保留 Store，以 React Redux Provider 提供 Context |
| `src/store/hooks.ts` | 提供已綁定 Store 型別的 Dispatch、Selector 與 Store Hooks |
| `src/app/layout.tsx` | 在 `body` 內以 `StoreProvider` 包住頁面，保留 Layout 的 Server Component 身分 |

## Store 生命週期

- `makeStore` 每次呼叫建立獨立實例，不匯出伺服器全域共用的 Store。
- `StoreProvider` 以 `useState(makeStore)` 延遲初始化；同一次掛載的重新渲染保留 Store，不在每次 render 重建。
- 瀏覽器目前的元件樹共用 Root Layout 所提供的 Store；伺服器端不同請求不共用此 Store。
- Provider 不增加 DOM，不主動取得 API 資料，也不把傳入的 Server Component 子節點改成 Client Component。
- 保留 Redux Toolkit 預設 middleware；Redux DevTools 僅於非 Production 啟用。

## Typed Hooks

Client Component 從 `@/store/hooks` 引用：

| Hook | 用途 |
| --- | --- |
| `useAppDispatch()` | 取得 `AppDispatch`，供後續派送 action |
| `useAppSelector(selector)` | 以 `RootState` 型別選取狀態 |
| `useAppStore()` | 取得目前 Provider 的 `AppStore`，僅於需要直接存取實例時使用 |

型別可從 `@/store/store` 以 `import type` 引用。Server Component 不使用這些 Hooks，也不直接讀寫 Store。

## 後續接入與目前邊界

目前 `RootState` 為空物件，使用 `combineSlices()` 作為空的 reducer 組合入口；沒有用範例 counter 或其他假 slice 填入業務狀態。

後續新增狀態時，在 `store.ts` 的 `combineSlices(...)` 組合實際 slice 或 reducer map；全域狀態放在 `src/store`，單一 Page 的 Redux 定義放在該 Page 的 `_store`。依專案規範於啟動時集中註冊，不讓 Feature 自行建立第二個 Store，也不預設採用動態注入。

各 Page 的 `_store` 離開路由區段後，須由該區段 Layout 處理重設；本次沒有頁面 slice，因此未加入重設 action 或路由監聽。未新增業務 slice、Token 管理、登入整合、RTK Query、`redux-persist` 或 localStorage；重新整理不還原狀態。

## 關聯文件

- [前端架構]：Redux 定義位置與路由區段重設
- [前端狀態管理]：哪些狀態應放 Redux
- [Redux Next.js 官方指引]：每個請求建立 Store 與 Provider
- [React Redux 型別指引]：Typed Hooks

[前端架構]: ../architecture.md
[前端狀態管理]: ../state-management.md
[Redux Next.js 官方指引]: https://redux.js.org/usage/nextjs
[React Redux 型別指引]: https://redux.js.org/react-redux/using-react-redux/usage-with-typescript
