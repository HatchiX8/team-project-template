import { createSlice, nanoid } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";

export type ToastEntry = {
  id: string;
  kind: "success" | "error";
  message: string;
  expiresAt: number | null;
};

type FeedbackState = { toasts: ToastEntry[] };

export const feedbackSlice = createSlice({
  name: "feedback",
  initialState: (): FeedbackState => ({ toasts: [] }),
  reducers: {
    addToast: {
      prepare(kind: ToastEntry["kind"], message: string) {
        return {
          payload: {
            id: nanoid(),
            kind,
            message,
            expiresAt: kind === "success" ? Date.now() + 3_000 : null,
          },
        };
      },
      reducer(state, action: PayloadAction<ToastEntry>) {
        state.toasts.push(action.payload);
      },
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter(
        (toast) => toast.id !== action.payload,
      );
    },
  },
});

export const { addToast, dismissToast } = feedbackSlice.actions;
