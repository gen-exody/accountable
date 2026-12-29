/** Money, dates, times and percentages as text, and typed dollars as cents. */

const currency = (options: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", ...options });

const dollars = currency({ minimumFractionDigits: 0, maximumFractionDigits: 0 });
const dollarsAndCents = currency({});
const compact = [0, 1, 2].map((digits) =>
  currency({ notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: digits }),
);

/** `$12,500`, with cents only when there are some. */
export function money(cents: number): string {
  return (cents % 100 === 0 ? dollars : dollarsAndCents).format(cents / 100);
}

/** Whole dollars, with half a dollar rounded up. For expected revenue. */
export function wholeDollars(cents: number): string {
  return dollars.format(Math.floor((cents + 50) / 100));
}

/** `$1.2M`, `$64K` or `$6.4K`, for charts. */
export function shortMoney(cents: number): string {
  const value = cents / 100;
  if (value < 1000) return wholeDollars(cents);
  const digits = value >= 1_000_000 ? 2 : value < 9_950 ? 1 : 0;
  return compact[digits].format(value);
}

export const percent = (value: number): string => `${value}%`;

const longDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

/** Midnight at the start of a calendar date, in local time. */
const localDate = (isoDate: string): Date => new Date(`${isoDate}T00:00`);

/** `Dec 28, 2026`, from a plain calendar date such as `2026-12-28`. */
export const date = (isoDate: string): string => longDate.format(localDate(isoDate));

const pad = (value: number) => String(value).padStart(2, "0");

/** The calendar date of a moment in local time, such as `2026-12-28`. */
export const isoDate = (moment: Date): string =>
  `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`;

export const today = (): string => isoDate(new Date());

/** What a date and time field holds, in local time, such as `2026-12-28T09:40`. */
export const localDateTime = (moment: Date): string =>
  `${isoDate(moment)}T${pad(moment.getHours())}:${pad(moment.getMinutes())}`;

// Some versions of Chrome and Node put a narrow space before AM and PM
const clockTime = (moment: Date): string => time.format(moment).replace(/\s/g, " ");

/** `Dec 28, 2026, 9:40 AM`, in local time. */
export function dateTime(utc: string): string {
  const moment = new Date(utc);
  return `${longDate.format(moment)}, ${clockTime(moment)}`;
}

/** `Today, 9:40 AM`, or only the date for an earlier day. */
export function when(utc: string, now = new Date()): string {
  const moment = new Date(utc);
  return isoDate(moment) === isoDate(now) ? `Today, ${clockTime(moment)}` : longDate.format(moment);
}

const monthName = new Intl.DateTimeFormat("en-US", { month: "short" });

/** `Dec` or, in full, `Dec 2026`, from a month such as `2026-12`. */
export function month(isoMonth: string, full = false): string {
  const name = monthName.format(localDate(`${isoMonth}-01`));
  return full ? `${name} ${isoMonth.slice(0, 4)}` : name;
}

const TYPED_DOLLARS = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)?(?:\.(\d{0,2}))?$/;

/** Cents, from typed dollars such as `12,500.50`. Null when it isn't an amount. */
export function parseDollars(typed: string): number | null {
  const match = TYPED_DOLLARS.exec(typed.trim());
  if (!match || (!match[1] && !match[2])) return null;
  return Number((match[1] ?? "0").replaceAll(",", "")) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

/** What the value field holds when a deal is edited: `12,500.50`, without the dollar sign. */
export const typedDollars = (cents: number): string => money(cents).replace("$", "");
