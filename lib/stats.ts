import {
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { DRINK_CATEGORIES, type Category, type Trigger } from "@/lib/constants";
import { computeCurrentStreak, computeLongestStreak, todayInTimezone } from "@/lib/streaks";
import type { AnalyticsData, DashboardStats, Entry } from "@/types/database";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function computeDashboardStats(
  entries: Pick<Entry, "amount_cents" | "entry_date">[],
  timezone: string,
  now = new Date(),
): DashboardStats {
  const today = todayInTimezone(timezone, now);
  const todayDate = parseISO(today);
  const weekStart = format(startOfWeek(todayDate, { weekStartsOn: 0 }), "yyyy-MM-dd");
  const weekEnd = format(endOfWeek(todayDate, { weekStartsOn: 0 }), "yyyy-MM-dd");
  const monthStart = format(startOfMonth(todayDate), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(todayDate), "yyyy-MM-dd");

  let totalSavedCents = 0;
  let savedTodayCents = 0;
  let savedThisWeekCents = 0;
  let savedThisMonthCents = 0;

  for (const entry of entries) {
    totalSavedCents += entry.amount_cents;
    if (entry.entry_date === today) savedTodayCents += entry.amount_cents;
    if (entry.entry_date >= weekStart && entry.entry_date <= weekEnd) {
      savedThisWeekCents += entry.amount_cents;
    }
    if (entry.entry_date >= monthStart && entry.entry_date <= monthEnd) {
      savedThisMonthCents += entry.amount_cents;
    }
  }

  return {
    totalSavedCents,
    savedTodayCents,
    savedThisWeekCents,
    savedThisMonthCents,
    totalEntries: entries.length,
    currentStreak: computeCurrentStreak(
      entries.map((e) => e.entry_date),
      timezone,
      now,
    ),
  };
}

export function computeAnalytics(entries: Entry[]): AnalyticsData {
  const byDate = new Map<string, number>();
  const byCategory = new Map<Category, { amountCents: number; count: number }>();
  const byWeekday = new Map<number, number>();
  const byName = new Map<string, number>();
  const byTrigger = new Map<Trigger, number>();
  const byMonth = new Map<string, number>();

  let totalCents = 0;

  for (const entry of entries) {
    totalCents += entry.amount_cents;
    byDate.set(entry.entry_date, (byDate.get(entry.entry_date) ?? 0) + entry.amount_cents);

    const cat = byCategory.get(entry.category) ?? { amountCents: 0, count: 0 };
    cat.amountCents += entry.amount_cents;
    cat.count += 1;
    byCategory.set(entry.category, cat);

    // Calendar weekday from yyyy-MM-dd (UTC components match the date string).
    const [y, m, d] = entry.entry_date.split("-").map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    byWeekday.set(weekday, (byWeekday.get(weekday) ?? 0) + entry.amount_cents);

    byName.set(entry.name, (byName.get(entry.name) ?? 0) + 1);

    if (entry.trigger) {
      byTrigger.set(entry.trigger, (byTrigger.get(entry.trigger) ?? 0) + 1);
    }

    const month = entry.entry_date.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) ?? 0) + entry.amount_cents);
  }

  const sortedDates = [...byDate.keys()].sort();
  let cumulative = 0;
  const savingsOverTime = sortedDates.map((date) => {
    const amountCents = byDate.get(date) ?? 0;
    cumulative += amountCents;
    return { date, amountCents, cumulativeCents: cumulative };
  });

  let topTemptation: AnalyticsData["topTemptation"] = null;
  for (const [name, count] of byName) {
    if (!topTemptation || count > topTemptation.count) {
      topTemptation = { name, count };
    }
  }

  let topTrigger: AnalyticsData["topTrigger"] = null;
  for (const [trigger, count] of byTrigger) {
    if (!topTrigger || count > topTrigger.count) {
      topTrigger = { trigger, count };
    }
  }

  const uniqueDays = sortedDates.length;
  const averagePerDayCents = uniqueDays === 0 ? 0 : Math.round(totalCents / uniqueDays);

  return {
    savingsOverTime,
    byCategory: [...byCategory.entries()]
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.amountCents - a.amountCents),
    byWeekday: WEEKDAY_LABELS.map((label, weekday) => ({
      weekday,
      label,
      amountCents: byWeekday.get(weekday) ?? 0,
    })),
    topTemptation,
    topTrigger,
    averagePerDayCents,
    longestStreak: computeLongestStreak(entries.map((e) => e.entry_date)),
    monthlySavings: [...byMonth.entries()]
      .map(([month, amountCents]) => ({ month, amountCents }))
      .sort((a, b) => a.month.localeCompare(b.month)),
  };
}

export function countDrinkEntries(entries: Pick<Entry, "category">[]): number {
  return entries.filter((e) =>
    DRINK_CATEGORIES.includes(e.category as Category),
  ).length;
}

export function sumAllocated(goals: { allocated_amount_cents: number }[]): number {
  return goals.reduce((sum, g) => sum + g.allocated_amount_cents, 0);
}
