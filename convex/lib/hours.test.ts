import { describe, expect, test } from "vitest";
import { cairoTime, isOpenAt, isShopOpen, nextOpening, todayRanges } from "./hours";

// 2026-11-04 is a Wednesday (day 3). Egypt is UTC+2 in late October (DST ended).
const cairo = (iso: string) => new Date(`${iso}+02:00`).getTime();

describe("cairoTime", () => {
  test("reads weekday and minute in Africa/Cairo", () => {
    expect(cairoTime(cairo("2026-11-04T13:30:00"))).toEqual({ day: 3, minute: 810 });
  });
});

describe("isOpenAt", () => {
  const daytime = [{ day: 3, open: 9 * 60, close: 23 * 60 }];

  test("open inside a same-day range, closed at the close minute", () => {
    expect(isOpenAt(daytime, cairo("2026-11-04T09:00:00"))).toBe(true);
    expect(isOpenAt(daytime, cairo("2026-11-04T22:59:00"))).toBe(true);
    expect(isOpenAt(daytime, cairo("2026-11-04T23:00:00"))).toBe(false);
    expect(isOpenAt(daytime, cairo("2026-11-04T08:59:00"))).toBe(false);
  });

  test("closed on a day with no range", () => {
    expect(isOpenAt(daytime, cairo("2026-11-05T12:00:00"))).toBe(false);
  });

  test("overnight range stays open past midnight into the next day", () => {
    const overnight = [{ day: 3, open: 18 * 60, close: 2 * 60 }];
    expect(isOpenAt(overnight, cairo("2026-11-04T23:30:00"))).toBe(true);
    expect(isOpenAt(overnight, cairo("2026-11-05T01:59:00"))).toBe(true);
    expect(isOpenAt(overnight, cairo("2026-11-05T02:00:00"))).toBe(false);
    expect(isOpenAt(overnight, cairo("2026-11-04T17:00:00"))).toBe(false);
  });

  test("Saturday overnight wraps into Sunday", () => {
    const saturday = [{ day: 6, open: 20 * 60, close: 3 * 60 }];
    expect(isOpenAt(saturday, cairo("2026-11-08T01:00:00"))).toBe(true);
  });
});

test("paused shop is closed even inside its hours", () => {
  const hours = [{ day: 3, open: 0, close: 0 }];
  expect(isShopOpen({ hours, paused: false }, cairo("2026-11-04T12:00:00"))).toBe(true);
  expect(isShopOpen({ hours, paused: true }, cairo("2026-11-04T12:00:00"))).toBe(false);
});

describe("todayRanges", () => {
  test("includes the after-midnight part of yesterday's overnight range", () => {
    const thursdayNight = [{ day: 4, open: 18 * 60, close: 2 * 60 }];
    expect(todayRanges(thursdayNight, cairo("2026-11-06T01:00:00"))).toEqual([{ day: 5, open: 0, close: 120 }]);
    expect(todayRanges(thursdayNight, cairo("2026-11-06T03:00:00"))).toEqual([]);
    expect(todayRanges(thursdayNight, cairo("2026-11-07T01:00:00"))).toEqual([]);
  });

  test("a 24h range doesn't spill into the next day", () => {
    const allDay = [{ day: 3, open: 0, close: 0 }];
    expect(todayRanges(allDay, cairo("2026-11-05T01:00:00"))).toEqual([]);
  });
});

test("nextOpening finds later today, skips a closed day, and wraps past Saturday", () => {
  const closedThursday = [0, 1, 2, 3, 5, 6].map((day) => ({ day, open: 12 * 60, close: 2 * 60 }));
  expect(nextOpening(closedThursday, cairo("2026-11-04T09:00:00"))).toEqual({ daysAhead: 0, minute: 12 * 60 });
  expect(nextOpening(closedThursday, cairo("2026-11-05T03:00:00"))).toEqual({ daysAhead: 1, minute: 12 * 60 });
  expect(nextOpening([{ day: 0, open: 10 * 60, close: 22 * 60 }], cairo("2026-11-07T23:00:00"))).toEqual({
    daysAhead: 1,
    minute: 10 * 60,
  });
  expect(nextOpening([], cairo("2026-11-04T09:00:00"))).toBeNull();
});
