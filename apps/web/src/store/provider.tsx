"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { persistStore } from "redux-persist";

import { makeStore } from "@/store/store";

type StoreProviderProps = Readonly<{
  children: ReactNode;
}>;

// 每個 Provider 掛載持有自己的 Store；重新渲染時保留同一個實例。
// 不加入額外 DOM，也不使用 PersistGate：畫面不等待瀏覽器保存的資料。
export function StoreProvider({ children }: StoreProviderProps) {
  const [store] = useState(makeStore);

  // 掛載後才讀回瀏覽器保存的資料，讓伺服器與瀏覽器第一次渲染的內容一致。
  useEffect(() => {
    const persistor = persistStore(store);
    return () => {
      persistor.pause();
    };
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
