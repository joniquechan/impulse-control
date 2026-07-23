import {
  differenceInCalendarDays,
  parseISO,
  startOfDay,
} from "date-fns";

/** Unique calendar dates (yyyy-MM-dd) that have at least one entry, sorted ascending. */
export function uniqueEntryDates(entryDates: string[]): string[] {
  return [...new Set(entryDates)].sort();
}

function shiftDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function todayInTimezone(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Current streak: consecutive days ending today or yesterday (if no entry today yet).
 * Missing an entire day resets the streak.
 */
export function computeCurrentStreak(
  entryDates: string[],
  timezone: string,
  now = new Date(),
): number {
  const dates = uniqueEntryDates(entryDates);
  if (dates.length === 0) return 0;

  const today = todayInTimezone(timezone, now);
  const dateSet = new Set(dates);

  let cursor = today;
  if (!dateSet.has(today)) {
    const yesterday = shiftDate(today, -1);
    if (!dateSet.has(yesterday)) return 0;
    cursor = yesterday;
  }

  let streak = 0;
  while (dateSet.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }

  return streak;
}

export function computeLongestStreak(entryDates: string[]): number {
  const dates = uniqueEntryDates(entryDates);
  if (dates.length === 0) return 0;

  let longest = 1;
  let current = 1;

  for (let i = 1; i < dates.length; i++) {
    const prev = startOfDay(parseISO(dates[i - 1]));
    const curr = startOfDay(parseISO(dates[i]));
    const gap = differenceInCalendarDays(curr, prev);

    if (gap === 1) {
      current += 1;
      longest = Math.max(longest, current);
    } else if (gap > 1) {
      current = 1;
    }
  }

  return longest;
}
