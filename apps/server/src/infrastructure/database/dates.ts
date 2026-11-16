import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone.js";
import utc from "dayjs/plugin/utc.js";

dayjs.extend(utc);
dayjs.extend(timezone);

const taipei = "Asia/Taipei";

function requireValidDate(value: Date): void {
  if (!Number.isFinite(value.getTime())) {
    throw new Error("日期必須是有效的 Date");
  }
}

export function parseDateOnly(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("純日期必須使用 YYYY-MM-DD");
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new Error("純日期不存在");
  }
  return date;
}

export function formatDateOnly(value: Date): string {
  requireValidDate(value);
  const date = value.toISOString().slice(0, 10);
  if (parseDateOnly(date).getTime() !== value.getTime()) {
    throw new Error("純日期的 Prisma 傳遞值必須是 UTC 午夜");
  }
  return date;
}

export function parseDateTime(value: string): Date {
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(
      value,
    )
  ) {
    throw new Error("日期時間必須包含明確時區與秒數");
  }
  parseDateOnly(value.slice(0, 10));
  if (
    Number(value.slice(11, 13)) > 23 ||
    Number(value.slice(14, 16)) > 59 ||
    Number(value.slice(17, 19)) > 59
  ) {
    throw new Error("日期時間不存在");
  }
  const date = new Date(value);
  requireValidDate(date);
  return date;
}

// 僅供 Adapter 邊界使用：將台北年月日時分秒暫以 UTC 格式承載。
export function encodeDateTime(value: Date): Date {
  requireValidDate(value);
  return new Date(
    `${dayjs(value).tz(taipei).format("YYYY-MM-DDTHH:mm:ss.SSS")}Z`,
  );
}

export function decodeDateTime(value: string): string {
  const encoded = parseDateTime(value);
  const local = encoded.toISOString().slice(0, -1);
  return dayjs.tz(local, taipei).toDate().toISOString();
}

// 原生 SQL 缺少參數的 DB 型別；明確提供本地文字，交由 SQL CAST 決定型別。
export function sqlDateTime(value: Date): string {
  requireValidDate(value);
  return dayjs(value).tz(taipei).format("YYYY-MM-DD HH:mm:ss.SSS");
}

export function sqlDateOnly(value: string): string {
  return formatDateOnly(parseDateOnly(value));
}

export function taipeiDayRange(value: string): { gte: Date; lt: Date } {
  const day = parseDateOnly(value);
  const next = new Date(day.getTime());
  next.setUTCDate(next.getUTCDate() + 1);
  return {
    gte: dayjs.tz(`${value}T00:00:00.000`, taipei).toDate(),
    lt: dayjs.tz(`${formatDateOnly(next)}T00:00:00.000`, taipei).toDate(),
  };
}
