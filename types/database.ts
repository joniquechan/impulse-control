import type { Category, Currency, Trigger } from "@/lib/constants";

export type ThemePreference = "system" | "light" | "dark";

export type Profile = {
  id: string;
  display_name: string | null;
  currency: Currency;
  theme: ThemePreference;
  timezone: string;
  created_at: string;
  updated_at: string;
};

export type Entry = {
  id: string;
  user_id: string;
  name: string;
  amount_cents: number;
  category: Category;
  notes: string | null;
  trigger: Trigger | null;
  entry_date: string;
  created_at: string;
  updated_at: string;
};

export type Goal = {
  id: string;
  user_id: string;
  name: string;
  target_amount_cents: number;
  allocated_amount_cents: number;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
};

export type AchievementCriteriaType =
  | "entry_count"
  | "total_cents"
  | "category_count"
  | "streak_days";

export type Achievement = {
  id: string;
  title: string;
  description: string;
  icon: string;
  criteria_type: AchievementCriteriaType;
  criteria_value: number;
  criteria_meta: string | null;
  sort_order: number;
};

export type UserAchievement = {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
};

export type DashboardStats = {
  totalSavedCents: number;
  savedTodayCents: number;
  savedThisWeekCents: number;
  savedThisMonthCents: number;
  totalEntries: number;
  currentStreak: number;
};

export type AnalyticsData = {
  savingsOverTime: { date: string; amountCents: number; cumulativeCents: number }[];
  byCategory: { category: Category; amountCents: number; count: number }[];
  byWeekday: { weekday: number; label: string; amountCents: number }[];
  topTemptation: { name: string; count: number } | null;
  topTrigger: { trigger: Trigger; count: number } | null;
  averagePerDayCents: number;
  longestStreak: number;
  monthlySavings: { month: string; amountCents: number }[];
};
