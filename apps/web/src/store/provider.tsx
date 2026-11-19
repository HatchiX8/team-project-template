"use client";
import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { makeStore } from "@/store/store";

/** 每次掛載持有自己的 Store，不跨 SSR 請求共用，也不持久化。 */
export function StoreProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [store] = useState(makeStore);
  return <Provider store={store}>{children}</Provider>;
}
