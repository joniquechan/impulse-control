import { createClient } from "@/lib/supabase/server";
import { DRINK_CATEGORIES, type Category } from "@/lib/constants";
import { computeCurrentStreak, computeLongestStreak } from "@/lib/streaks";
import type { Achievement, Entry } from "@/types/database";

type UnlockContext = {
  userId: string;
  entries: Pick<Entry, "amount_cents" | "entry_date" | "category">[];
  timezone: string;
};

function countByCategoryMeta(
  entries: UnlockContext["entries"],
  criteriaMeta: string | null,
): number {
  if (criteriaMeta === "fun_drink" || criteriaMeta === "drinks" || !criteriaMeta) {
    return entries.filter((e) =>
      DRINK_CATEGORIES.includes(e.category as Category),
    ).length;
  }

  return entries.filter((e) => e.category === criteriaMeta).length;
}

function meetsCriteria(achievement: Achievement, ctx: UnlockContext): boolean {
  const totalCents = ctx.entries.reduce((s, e) => s + e.amount_cents, 0);
  const entryCount = ctx.entries.length;
  const currentStreak = computeCurrentStreak(
    ctx.entries.map((e) => e.entry_date),
    ctx.timezone,
  );
  const longestStreak = computeLongestStreak(
    ctx.entries.map((e) => e.entry_date),
  );
  const streak = Math.max(currentStreak, longestStreak);

  switch (achievement.criteria_type) {
    case "entry_count":
      return entryCount >= achievement.criteria_value;
    case "total_cents":
      return totalCents >= achievement.criteria_value;
    case "category_count":
      return (
        countByCategoryMeta(ctx.entries, achievement.criteria_meta) >=
        achievement.criteria_value
      );
    case "streak_days":
      return streak >= achievement.criteria_value;
    default:
      return false;
  }
}

export type EvaluateAchievementsResult = {
  ids: string[];
  titles: string[];
};

/**
 * Unlock newly met achievements and revoke ones that no longer qualify
 * (so deletes/edits keep the board honest).
 */
export async function evaluateAchievements(
  ctx: UnlockContext,
): Promise<EvaluateAchievementsResult> {
  const supabase = await createClient();

  const [{ data: achievements }, { data: unlocked }] = await Promise.all([
    supabase.from("achievements").select("*").order("sort_order"),
    supabase
      .from("user_achievements")
      .select("achievement_id")
      .eq("user_id", ctx.userId),
  ]);

  if (!achievements?.length) return { ids: [], titles: [] };

  const catalog = achievements as Achievement[];
  const unlockedIds = new Set((unlocked ?? []).map((u) => u.achievement_id));
  const toInsert: { user_id: string; achievement_id: string }[] = [];
  const newlyUnlocked: Achievement[] = [];
  const toRevoke: string[] = [];

  for (const achievement of catalog) {
    const met = meetsCriteria(achievement, ctx);
    const has = unlockedIds.has(achievement.id);

    if (met && !has) {
      toInsert.push({ user_id: ctx.userId, achievement_id: achievement.id });
      newlyUnlocked.push(achievement);
    } else if (!met && has) {
      toRevoke.push(achievement.id);
    }
  }

  if (toInsert.length) {
    await supabase.from("user_achievements").insert(toInsert);
  }

  if (toRevoke.length) {
    await supabase
      .from("user_achievements")
      .delete()
      .eq("user_id", ctx.userId)
      .in("achievement_id", toRevoke);
  }

  return {
    ids: newlyUnlocked.map((a) => a.id),
    titles: newlyUnlocked.map((a) => a.title),
  };
}
