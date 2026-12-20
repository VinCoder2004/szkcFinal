export type PeriodName =
  | "Last 7 days"
  | "Last 30 days"
  | "This month"
  | "This week"
  | "This quarter"
  | "YTD"
  | "Last 1 year"
  | "Last 3 years"
  | "Last 5 years"
  | "All time"
  | "Custom range";

export const PERIODS: PeriodName[] = [
  "Last 7 days",
  "This week",
  "Last 30 days",
  "This month",
  "This quarter",
  "YTD",
  "Last 1 year",
  "Last 3 years",
  "Last 5 years",
  "All time",
];

/** Dropdown layout: presets grouped by how far back they look. */
export const PERIOD_GROUPS: { label: string; items: PeriodName[] }[] = [
  { label: "Recent", items: ["Last 7 days", "This week", "Last 30 days"] },
  { label: "Calendar", items: ["This month", "This quarter", "YTD"] },
  { label: "Long range", items: ["Last 1 year", "Last 3 years", "Last 5 years", "All time"] },
];
const HISTORY: PeriodName[] = ["Last 1 year", "Last 3 years", "Last 5 years"];

export type MonthlyRow = { month: string; grossSales: number; orders: number };
export type DailyRow = { day: string; grossSales: number; orders: number };
export type DailySeries = {
  rows: DailyRow[];
  from: string;
  to: string;
  ok?: boolean;
};
export type DivisionSeries = {
  monthly: MonthlyRow[];
  daily?: DailySeries | null;
};
export type Sum = { sales: number; orders: number; approx: boolean };
export type Window = {
  start: string;
  end: string;
  prevStart: string | null;
  prevEnd: string | null;
};

const MS = 86400000;
const toDate = (day: string) => new Date(`${day}T00:00:00Z`);
const fmt = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (day: string, n: number) =>
  fmt(new Date(toDate(day).getTime() + n * MS));
export const daysBetween = (a: string, b: string) =>
  Math.round((toDate(b).getTime() - toDate(a).getTime()) / MS);
const monthEnd = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return fmt(new Date(Date.UTC(y, m, 0)));
};
const addMonths = (day: string, n: number) => {
  const d = toDate(day);
  return fmt(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)));
};
const minDay = (a: string, b: string) => (a < b ? a : b);
const maxDay = (a: string, b: string) => (a > b ? a : b);

function rawWindowFor(
  period: PeriodName,
  today: string,
  earliest: string,
): Window {
  const monthStart = `${today.slice(0, 8)}01`;
  switch (period) {
    case "This week": {
      // Monday to today, compared with the same elapsed days of the previous week
      const start = addDays(today, -((toDate(today).getUTCDay() + 6) % 7));
      const len = daysBetween(start, today);
      const prevStart = addDays(start, -7);
      return { start, end: today, prevStart, prevEnd: addDays(prevStart, len) };
    }
    case "Last 7 days":
      return { start: addDays(today, -6), end: today, prevStart: addDays(today, -13), prevEnd: addDays(today, -7) };
    case "Last 30 days":
      return { start: addDays(today, -29), end: today, prevStart: addDays(today, -59), prevEnd: addDays(today, -30) };
    case "This month": {
      const prevStart = addMonths(monthStart, -1);
      const len = daysBetween(monthStart, today);
      return { start: monthStart, end: today, prevStart, prevEnd: minDay(addDays(prevStart, len), addDays(monthStart, -1)) };
    }
    case "This quarter": {
      const m = Number(today.slice(5, 7));
      const qStart = `${today.slice(0, 5)}${String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, "0")}-01`;
      const prevStart = addMonths(qStart, -3);
      const len = daysBetween(qStart, today);
      return { start: qStart, end: today, prevStart, prevEnd: minDay(addDays(prevStart, len), addDays(qStart, -1)) };
    }
    case "YTD": {
      const y = Number(today.slice(0, 4));
      const md = today.slice(5);
      return { start: `${y}-01-01`, end: today, prevStart: `${y - 1}-01-01`, prevEnd: `${y - 1}-${md === "02-29" ? "02-28" : md}` };
    }
    case "Last 1 year":
      return { start: addDays(today, -364), end: today, prevStart: addDays(today, -729), prevEnd: addDays(today, -365) };
    case "Last 3 years":
      return yearsWindow(3, today);
    case "Last 5 years":
      return yearsWindow(5, today);
    default:
      return { start: minDay(earliest, today), end: today, prevStart: null, prevEnd: null };
  }
}

/** N whole calendar years back from today, compared with the N years before that. */
function yearsWindow(years: number, today: string): Window {
  const shift = (day: string, n: number) => {
    const d = toDate(day);
    // Feb 29 falls back to Feb 28 when the target year is not a leap year
    const t = new Date(Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate()));
    if (t.getUTCMonth() !== d.getUTCMonth()) t.setUTCDate(0);
    return fmt(t);
  };
  const start = addDays(shift(today, -years), 1);
  const prevEnd = addDays(start, -1);
  return { start, end: today, prevStart: addDays(shift(prevEnd, -years), 1), prevEnd };
}

/** Window for a period. The start is never earlier than the first day we have data for, and the
 *  previous-period comparison is dropped when that period would only be partly covered by data. */
export type CustomRange = { from: string; to: string };

export function windowFor(
  period: PeriodName,
  today: string,
  earliest: string,
  custom?: CustomRange,
): Window {
  let win: Window;
  if (period === "Custom range") {
    // end is capped at today; the comparison is the same number of days right before the range
    const end = minDay(custom?.to || today, today);
    const start = minDay(custom?.from || addDays(end, -29), end);
    const len = daysBetween(start, end);
    win = { start, end, prevStart: addDays(start, -(len + 1)), prevEnd: addDays(start, -1) };
  } else {
    win = rawWindowFor(period, today, earliest);
  }
  if (period === "All time") return win;
  const first = minDay(earliest, today);
  const start = maxDay(win.start, first);
  const prevOk = !!win.prevStart && win.prevStart >= first;
  return {
    start: minDay(start, win.end),
    end: win.end,
    prevStart: prevOk ? win.prevStart : null,
    prevEnd: prevOk ? win.prevEnd : null,
  };
}

export function isPeriodAvailable(
  period: PeriodName,
  today: string,
  earliest: string,
  graceDays = 31,
): boolean {
  if (!HISTORY.includes(period)) return true;
  const { start } = rawWindowFor(period, today, earliest);
  return daysBetween(start, earliest) <= graceDays;
}

/** Sales + orders for one division between two days (inclusive). Exact where daily data exists,
 *  whole months are exact from the monthly rows, only partial months without daily data are pro-rated. */
export function sumRange(series: DivisionSeries, a: string, b: string): Sum {
  const out: Sum = { sales: 0, orders: 0, approx: false };
  if (a > b) return out;
  const monthly = new Map(series.monthly.map((r) => [r.month, r]));
  const cov = series.daily && series.daily.ok !== false ? series.daily : null;
  const dailyByDay = new Map<string, DailyRow>();
  cov?.rows.forEach((r) => dailyByDay.set(r.day, r));

  for (let m = a.slice(0, 7); m <= b.slice(0, 7); m = addMonths(`${m}-01`, 1).slice(0, 7)) {
    const mStart = `${m}-01`;
    const mEnd = monthEnd(m);
    const lo = maxDay(a, mStart);
    const hi = minDay(b, mEnd);
    if (lo > hi) continue;
    const row = monthly.get(m);
    const dim = daysBetween(mStart, mEnd) + 1;

    const cLo = cov ? maxDay(cov.from, mStart) : "";
    const cHi = cov ? minDay(cov.to, mEnd) : "";
    const hasCov = !!cov && cLo <= cHi;

    // days of this month the daily data covers (whole month) and of the window inside it
    let covSalesMonth = 0;
    let covOrdersMonth = 0;
    let covDaysMonth = 0;
    if (hasCov) {
      covDaysMonth = daysBetween(cLo, cHi) + 1;
      for (let d = cLo; d <= cHi; d = addDays(d, 1)) {
        const r = dailyByDay.get(d);
        if (r) { covSalesMonth += r.grossSales; covOrdersMonth += r.orders; }
      }
    }
    // covered part inside the window
    let wSales = 0;
    let wOrders = 0;
    let wCovDays = 0;
    if (hasCov) {
      const wLo = maxDay(lo, cLo);
      const wHi = minDay(hi, cHi);
      if (wLo <= wHi) {
        wCovDays = daysBetween(wLo, wHi) + 1;
        for (let d = wLo; d <= wHi; d = addDays(d, 1)) {
          const r = dailyByDay.get(d);
          if (r) { wSales += r.grossSales; wOrders += r.orders; }
        }
      }
    }
    // uncovered part: what the monthly row has beyond the covered days, spread over uncovered days
    const uncoveredMonth = dim - covDaysMonth;
    const uncoveredWindow = daysBetween(lo, hi) + 1 - wCovDays;
    if (uncoveredWindow > 0 && uncoveredMonth > 0) {
      const restSales = Math.max(0, (row?.grossSales ?? 0) - covSalesMonth);
      const restOrders = Math.max(0, (row?.orders ?? 0) - covOrdersMonth);
      wSales += (restSales * uncoveredWindow) / uncoveredMonth;
      wOrders += (restOrders * uncoveredWindow) / uncoveredMonth;
      if (uncoveredWindow < uncoveredMonth) out.approx = true;
    }
    out.sales += wSales;
    out.orders += wOrders;
  }
  return out;
}

export function percentChange(cur: number, prev: number | null): string {
  if (prev === null || !(prev > 0)) return "";
  const pct = ((cur - prev) / prev) * 100;
  return `${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`;
}

export type Bucket = { label: string; a: string; b: string };

/** Days for windows up to ~3 months, otherwise months (the first/last month may be partial). */
export function bucketsFor(win: Window, today: string): { buckets: Bucket[]; daily: boolean; partialLast: boolean } {
  const span = daysBetween(win.start, win.end) + 1;
  if (span <= 92) {
    const buckets: Bucket[] = [];
    for (let d = win.start; d <= win.end; d = addDays(d, 1)) {
      buckets.push({
        label: toDate(d).toLocaleString("en", { month: "short", day: "numeric", timeZone: "UTC" }),
        a: d,
        b: d,
      });
    }
    return { buckets, daily: true, partialLast: false };
  }
  const buckets: Bucket[] = [];
  for (let m = win.start.slice(0, 7); m <= win.end.slice(0, 7); m = addMonths(`${m}-01`, 1).slice(0, 7)) {
    buckets.push({
      label: toDate(`${m}-01`).toLocaleString("en", { month: "short", year: "2-digit", timeZone: "UTC" }),
      a: maxDay(win.start, `${m}-01`),
      b: minDay(win.end, monthEnd(m)),
    });
  }
  const last = buckets[buckets.length - 1];
  const partialLast = !!last && win.end === today && last.b < monthEnd(last.b.slice(0, 7));
  return { buckets, daily: false, partialLast };
}

export const prettyDay = (day: string) =>
  toDate(day).toLocaleString("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
