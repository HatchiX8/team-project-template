import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type AuthUser = { id: string; name: string; roleId: "admin" | "user" };
export type AuthSession = { accessToken: string; user: AuthUser };
type AuthState = {
  status: "checking" | "authenticated" | "anonymous";
  accessToken: string | null;
  user: AuthUser | null;
};
/** 僅記憶體狀態；登入與續登由新專案接入，不提供預設帳號。 */
export const authSlice = createSlice({
  name: "auth",
  initialState: (): AuthState => ({
    status: "anonymous",
    accessToken: null,
    user: null,
  }),
  reducers: {
    sessionStarted(state, action: PayloadAction<AuthSession>) {
      state.status = "authenticated";
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
    },
    sessionEnded(state) {
      state.status = "anonymous";
      state.accessToken = null;
      state.user = null;
    },
  },
});
export const { sessionStarted, sessionEnded } = authSlice.actions;
