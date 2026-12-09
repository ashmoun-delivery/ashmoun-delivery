import type { Infer } from "convex/values";
import type { weeklyHours } from "../schema";

export type WeeklyHours = Infer<typeof weeklyHours>;

const MINUTES_PER_DAY = 24 * 60;
const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;
const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const cairoClock = new Intl.DateTimeFormat("en-US", {
  timeZone: "Africa/Cairo",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function cairoTime(at: number) {
  const parts = cairoClock.formatToParts(new Date(at));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return {
    day: weekdays.indexOf(part("weekday")),
    minute: Number(part("hour")) * 60 + Number(part("minute")),
  };
}

// The range that is open at `at`, if any. A range whose close is at or before its open runs past
// midnight into the next day; open equal to close means 24 hours.
export function openRangeAt(hours: WeeklyHours, at: number) {
  const { day, minute } = cairoTime(at);
  const yesterday = (day + 6) % 7;
  return hours.find((range) => {
    const overnight = range.close <= range.open;
    if (range.day === day) {
      return minute >= range.open && (overnight || minute < range.close);
    }
    return overnight && range.day === yesterday && minute < range.close;
  });
}

export function isOpenAt(hours: WeeklyHours, at: number) {
  return openRangeAt(hours, at) !== undefined;
}

// When the next range opens after `at`: how many days from today in Cairo, and the minute of that day.
export function nextOpening(hours: WeeklyHours, at: number) {
  const { day, minute } = cairoTime(at);
  const now = day * MINUTES_PER_DAY + minute;
  const waits = hours
    .map((range) => (range.day * MINUTES_PER_DAY + range.open - now + MINUTES_PER_WEEK) % MINUTES_PER_WEEK)
    .filter((wait) => wait > 0);
  if (waits.length === 0) return null;
  const fromMidnight = minute + Math.min(...waits);
  return { daysAhead: Math.floor(fromMidnight / MINUTES_PER_DAY), minute: fromMidnight % MINUTES_PER_DAY };
}

// Today's ranges, plus yesterday's overnight range while its after-midnight part is still running.
export function todayRanges(hours: WeeklyHours, at: number) {
  const { day, minute } = cairoTime(at);
  const yesterday = (day + 6) % 7;
  const spill = hours
    .filter((range) => range.day === yesterday && range.close < range.open && minute < range.close)
    .map((range) => ({ day, open: 0, close: range.close }));
  return [...spill, ...hours.filter((range) => range.day === day)];
}

export function isShopOpen(
  shop: { hours: WeeklyHours; paused: boolean },
  at: number,
) {
  return !shop.paused && isOpenAt(shop.hours, at);
}

export function formatMinute(minute: number) {
  const m = minute % MINUTES_PER_DAY;
  const h24 = Math.floor(m / 60);
  const suffix = h24 < 12 ? "ص" : "م";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m % 60).padStart(2, "0")}\u00A0${suffix}`;
}
