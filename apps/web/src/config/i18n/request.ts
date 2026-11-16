import { getRequestConfig } from "next-intl/server";

import { DISPLAY_TIME_ZONE } from "@/config/date-time";
import { locale } from "@/config/i18n/config";
import messages from "@/config/locales/zh-TW.json";

// 由 next-intl plugin 載入，提供 Server Component 的請求層級設定。
export default getRequestConfig(() => ({
  locale,
  messages,
  // 明確指定台灣時區，避免 Client Provider 依執行環境猜測並產生警告。
  timeZone: DISPLAY_TIME_ZONE,
}));
