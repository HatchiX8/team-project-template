import type { AuthContext } from "@/types/index.js";

// 依 @types/express-serve-static-core 開放的擴充點，以 declaration merging 補上應用程式欄位。
declare global {
  namespace Express {
    interface Locals {
      /**
       * 由 requireAuth 寫入。業務 API 一律在 app.ts 先掛 requireAuth，
       * 因此型別宣告為必定存在；公開路由（如 /api/health）不得讀取。
       */
      auth: AuthContext;
    }
  }
}
