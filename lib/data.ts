import { DEFAULT_TIMEZONE } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { Entry, Goal, Profile } from "@/types/database";

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/**
 * Ensures a profile row exists (repairs missing trigger rows).
 * Returns null only when unauthenticated.
 */
export async function getProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (data) {
    return {
      ...data,
      currency: data.currency as Profile["currency"],
      theme: data.theme as Profile["theme"],
    };
  }

  const displayName =
    (user.user_metadata?.display_name as string | undefined) ||
    user.email?.split("@")[0] ||
    null;

  const { data: created, error } = await supabase
    .from("profiles")
    .upsert({
      id: user.id,
      display_name: displayName,
      currency: "USD",
      theme: "system",
      timezone: DEFAULT_TIMEZONE,
    })
    .select("*")
    .maybeSingle();

  if (error || !created) {
    // Profiles INSERT may be blocked by RLS; surface null so UI can redirect
    return null;
  }

  return {
    ...created,
    currency: created.currency as Profile["currency"],
    theme: created.theme as Profile["theme"],
  };
}

export async function getEntries(): Promise<Entry[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("entries")
    .select(
      "id, user_id, name, amount_cents, category, notes, trigger, entry_date, created_at, updated_at",
    )
    .eq("user_id", user.id)
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false });

  return (data ?? []) as Entry[];
}

export async function getGoals(): Promise<Goal[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("goals")
    .select(
      "id, user_id, name, target_amount_cents, allocated_amount_cents, is_completed, created_at, updated_at",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (data ?? []) as Goal[];
}

export async function getAchievementsWithUnlocks() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { achievements: [], unlockedIds: new Set<string>() };

  const [{ data: achievements }, { data: unlocked }] = await Promise.all([
    supabase.from("achievements").select("*").order("sort_order"),
    supabase
      .from("user_achievements")
      .select("achievement_id, unlocked_at")
      .eq("user_id", user.id),
  ]);

  return {
    achievements: achievements ?? [],
    unlockedIds: new Set((unlocked ?? []).map((u) => u.achievement_id)),
    unlockedAt: Object.fromEntries(
      (unlocked ?? []).map((u) => [u.achievement_id, u.unlocked_at]),
    ) as Record<string, string>,
  };
}
