import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

import { DATE_TIME_FORMAT, DISPLAY_TIME_ZONE } from "@/config/date-time";
import messages from "@/config/locales/zh-TW.json";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

// 接收含 Z 或 ±HH:mm 的 ISO 日期時間；秒及小數秒可省略。
const isoDateTime =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/u;

/**
 * 將 API 時間轉為台北時間顯示。Server／Client 可使用相同入口。
 * 空值回傳「—」；無效日期拋出 RangeError，由呼叫端處理。
 */
export function formatDateTime(value: string | null | undefined): string {
  if (value === null || value === undefined || value.trim() === "") {
    return messages.common.emptyValue;
  }

  const input = value.trim();
  const match = isoDateTime.exec(input);
  if (!match) {
    throw new RangeError("Expected an ISO date-time with an explicit time zone.");
  }

  // 先用 UTC 嚴格核對原始年月日時分秒，不受裝置時區或夏令時間影響。
  // 只呼叫一般 isValid() 會讓 2 月 30 日等溢位日期被自動進位。
  const calendar = `${match[1]}:${match[2] ?? "00"}`;
  if (!dayjs.utc(calendar, "YYYY-MM-DDTHH:mm:ss", true).isValid()) {
    throw new RangeError("Invalid calendar date or time.");
  }

  // 原字串的 offset 決定實際時間點，再轉換顯示時區，不改寫原始時間點。
  const parsed = dayjs(input);
  if (!parsed.isValid()) {
    throw new RangeError("Invalid date-time.");
  }

  return parsed.tz(DISPLAY_TIME_ZONE).format(DATE_TIME_FORMAT);
}
