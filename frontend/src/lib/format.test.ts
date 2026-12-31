import { describe, expect, it } from "vitest";
import {
  date,
  dateTime,
  localDateTime,
  money,
  month,
  parseDollars,
  shortMoney,
  typedDollars,
  when,
  wholeDollars,
} from "@/lib/format";

describe("money", () => {
  it("shows cents only when there are some", () => {
    expect(money(1_250_000)).toBe("$12,500");
    expect(money(1_250_050)).toBe("$12,500.50");
    expect(money(5)).toBe("$0.05");
    expect(money(0)).toBe("$0");
    expect(money(100_000_000_000)).toBe("$1,000,000,000");
  });

  it("rounds expected revenue to whole dollars, half a dollar up", () => {
    expect(wholeDollars(312_513)).toBe("$3,125");
    expect(wholeDollars(312_550)).toBe("$3,126");
    expect(wholeDollars(312_549)).toBe("$3,125");
    expect(wholeDollars(50)).toBe("$1");
    expect(wholeDollars(49)).toBe("$0");
  });

  it("shortens large amounts", () => {
    expect(shortMoney(120_000_000)).toBe("$1.2M");
    expect(shortMoney(138_455_000)).toBe("$1.38M");
    expect(shortMoney(6_400_000)).toBe("$64K");
    expect(shortMoney(1_119_500)).toBe("$11K");
    expect(shortMoney(640_000)).toBe("$6.4K");
    expect(shortMoney(85_000)).toBe("$850");
    expect(shortMoney(0)).toBe("$0");
    expect(shortMoney(150_000_000_000)).toBe("$1.5B");
  });

  it("never rounds up to 1000K or 10.0K", () => {
    expect(shortMoney(99_960_000)).toBe("$1M");
    expect(shortMoney(99_940_000)).toBe("$999K");
    expect(shortMoney(996_000)).toBe("$10K");
  });
});

describe("dates and times", () => {
  it("shows a calendar date without shifting it to another time zone", () => {
    expect(date("2026-12-28")).toBe("Dec 28, 2026");
    expect(date("2027-01-01")).toBe("Jan 1, 2027");
    expect(date("2028-02-29")).toBe("Feb 29, 2028");
  });

  it("shows moments in local time", () => {
    const moment = new Date(2026, 11, 28, 9, 40);
    expect(dateTime(moment.toISOString())).toBe("Dec 28, 2026, 9:40 AM");
    expect(localDateTime(moment)).toBe("2026-12-28T09:40");
  });

  it("says Today, with the time, only for today", () => {
    const now = new Date(2026, 11, 28, 15, 0);
    expect(when(new Date(2026, 11, 28, 0, 5).toISOString(), now)).toBe("Today, 12:05 AM");
    expect(when(new Date(2026, 11, 27, 23, 55).toISOString(), now)).toBe("Dec 27, 2026");
  });

  it("names months", () => {
    expect(month("2026-12")).toBe("Dec");
    expect(month("2026-01", true)).toBe("Jan 2026");
  });
});

describe("typed amounts", () => {
  it.each([
    ["12,500.50", 1_250_050],
    ["12500", 1_250_000],
    ["$12,500", 1_250_000],
    [" 0 ", 0],
    ["0.1", 10],
    [".5", 50],
    ["19.99", 1_999],
    ["1.", 100],
    ["1,000,000,000", 100_000_000_000],
  ])("reads %s as exact cents", (typed, cents) => expect(parseDollars(typed)).toBe(cents));

  it.each(["", " ", "abc", "-5", "12,5", "1,2,3", "1.234", "1e5", "$", ".", "12 500", "12.5.0"])(
    "refuses %j",
    (typed) => expect(parseDollars(typed)).toBeNull(),
  );

  it("fills the field with an amount it can read back", () => {
    expect(typedDollars(1_250_050)).toBe("12,500.50");
    expect(parseDollars(typedDollars(1_250_050))).toBe(1_250_050);
  });
});
