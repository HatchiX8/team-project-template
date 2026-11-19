import { combineSlices, configureStore } from "@reduxjs/toolkit";
import { authSlice } from "@/store/auth";
import { feedbackSlice } from "@/store/feedback";

export function makeStore() {
  return configureStore({
    reducer: combineSlices(authSlice, feedbackSlice),
    devTools: process.env.NODE_ENV !== "production",
  });
}
export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
