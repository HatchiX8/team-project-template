import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

import { DISPLAY_TIME_ZONE } from "@/config/date-time";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

export function getTaipeiDate(instant: string) {
  return dayjs(instant).tz(DISPLAY_TIME_ZONE).format("YYYY-MM-DD");
}

export function getDefaultPeriod(instant: string) {
  const today = getTaipeiDate(instant);
  return { startDate: `${today.slice(0, 7)}-01`, endDate: today };
}

export function exceedsOneYear(startDate: string, endDate: string) {
  const lastDay = dayjs.utc(startDate).add(1, "year").subtract(1, "day");
  return dayjs.utc(endDate).isAfter(lastDay, "day");
}

export function elapsedMinutes(start: string, end: string) {
  return dayjs(end).diff(dayjs(start), "minute", true);
}

export function displayDate(date: string) {
  return dayjs.utc(date, "YYYY-MM-DD", true).format("YYYY/MM/DD");
}
