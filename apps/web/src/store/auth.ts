import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export type AuthUser = {
  id: string;
  name: string;
  roleId: string;
  companyName: string;
};

export type AuthSession = { accessToken: string; user: AuthUser };

type AuthState = {
  /** checking：啟動時尚未確認登入狀態。 */
  status: "checking" | "authenticated" | "anonymous";
  accessToken: string | null;
  user: AuthUser | null;
  /** 自己的 LINE 頭像；由 LIFF 取得，不經過 Server。 */
  pictureUrl: string | null;
};

// 只有 pictureUrl 交給 redux-persist（見 store.ts），LINE 登入過期時沿用；
// Token 只放記憶體，重新整理後由換票 API 恢復。
export const authSlice = createSlice({
  name: "auth",
  initialState: (): AuthState => ({
    status: "checking",
    accessToken: null,
    user: null,
    pictureUrl: null,
  }),
  reducers: {
    sessionStarted(state, action: PayloadAction<AuthSession>) {
      state.status = "authenticated";
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
    },
    /** 登出或換票失敗；一併清除瀏覽器保存的頭像網址。 */
    sessionEnded(state) {
      state.status = "anonymous";
      state.accessToken = null;
      state.user = null;
      state.pictureUrl = null;
    },
    pictureLoaded(state, action: PayloadAction<string>) {
      state.pictureUrl = action.payload;
    },
  },
});

export const { sessionStarted, sessionEnded, pictureLoaded } =
  authSlice.actions;
