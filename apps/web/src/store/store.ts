import { combineSlices, configureStore } from "@reduxjs/toolkit";
import {
  FLUSH,
  PAUSE,
  PERSIST,
  persistReducer,
  PURGE,
  REGISTER,
  REHYDRATE,
} from "redux-persist";
import createWebStorage from "redux-persist/lib/storage/createWebStorage";
import type { WebStorage } from "redux-persist";

import { authSlice } from "@/store/auth";
import { feedbackSlice } from "@/store/feedback";

// 伺服器渲染沒有 localStorage；改用不保存任何內容的儲存，避免 redux-persist 回報錯誤。
function createPersistStorage(): WebStorage {
  if (typeof window !== "undefined") return createWebStorage("local");
  return {
    getItem: () => Promise.resolve(null),
    setItem: () => Promise.resolve(),
    removeItem: () => Promise.resolve(),
  };
}

// 登入狀態只保存自己的 LINE 頭像網址；Token、登入者與登入狀態只放記憶體。
const authPersistConfig = {
  key: "auth",
  storage: createPersistStorage(),
  whitelist: ["pictureUrl"],
};

// 只提供建立函式，不匯出模組層級的 Store，避免不同伺服器請求共用狀態。
export function makeStore() {
  // 集中組合全域 slice；Toast 不持久化。
  const rootReducer = combineSlices(feedbackSlice, {
    [authSlice.reducerPath]: persistReducer(
      authPersistConfig,
      authSlice.reducer,
    ),
  });

  return configureStore({
    reducer: rootReducer,
    devTools: process.env.NODE_ENV !== "production",
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        // redux-persist 的內部 action 帶有函式，不屬於應用程式狀態。
        serializableCheck: {
          ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
        },
      }),
  });
}

// 由實際 Store 推導，後續新增 reducer 時不需另外維護重複的狀態型別。
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
