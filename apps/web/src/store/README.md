# 全域狀態

> **文件狀態：已核准。** 2026-11-19 工程師於本聊天確認修改建議並指示執行清洗，核准本輪修訂；原有未決事項維持未決。核准不代表實作驗證完成或授權操作資料庫。

> 放置全站 Redux Store、Typed Hooks、Provider，以及跨頁共用或離開路由區段後仍須保留的狀態。

## 適用範圍

- 多個 Page 或 Feature 共用的狀態，例如目前登入者資訊。
- 需要保存在瀏覽器、離開路由區段後仍須保留的狀態，例如列表篩選條件。

## 狀態管理規則

- 全站只有一個 Redux Store，由此處引用各 Page 的 `app/<route>/_store` 在啟動時組合；新增 Page 的 `_store` 時，必須同步加入。此處只能引用 `_store`，禁止引用 `app` 的其他檔案。
- 其他只屬於單一 Page 的狀態放在該 Page 的 `_store`，離開路由區段時重設；此處的狀態不重設。
- 頁面區域狀態、表單狀態與單一元件狀態禁止預設放入 Redux。
- 本輪移除頭像與登入持久化；access token、目前帳號與角色只存記憶體，Toast 不持久化。新專案偏好儲存另依狀態管理規範。

詳細規則見[前端架構：Redux 定義位置]與[前端狀態管理]。

## 目前基礎入口

| 檔案 | 責任 |
| --- | --- |
| `store.ts` | `makeStore` 與推導出的 `AppStore`、`RootState`、`AppDispatch` |
| `provider.tsx` | 已由 Root Layout 掛載的 `StoreProvider` |
| `hooks.ts` | `useAppDispatch`、`useAppSelector`、`useAppStore` |
| `feedback.ts` | Toast 佇列、加入與關閉 action；由 makeStore 組合，不持久化 |
| `auth.ts` | 記憶體登入狀態、access token 與使用者 id／name／roleId，不持久化 |

目前除操作回饋與登入狀態外沒有業務 slice；持久化只用在登入狀態的頭像網址，由 `provider.tsx` 掛載後讀回。Redux 基礎使用方式見[Redux 基礎接線]；Toast 已由 Root Layout 的版面容器接入，用法見[操作回饋使用說明]。

## 關聯文件

- [前端架構：Redux 定義位置]
- [前端狀態管理]
- [Redux 基礎接線]

[前端架構：Redux 定義位置]: ../../docs/architecture.md#redux-定義位置
[前端狀態管理]: ../../docs/state-management.md#狀態放置位置
[Redux 基礎接線]: ../../docs/setup/redux-store.md
[操作回饋使用說明]: ../lib/feedback/README.md
