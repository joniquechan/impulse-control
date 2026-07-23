"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { evaluateAchievements } from "@/lib/achievements";
import { CATEGORIES, TRIGGERS } from "@/lib/constants";
import { rebalanceGoalAllocations } from "@/lib/goals";
import { createClient } from "@/lib/supabase/server";
import { todayInTimezone } from "@/lib/streaks";
import type { Category, Trigger } from "@/lib/constants";
import type { Entry, Profile } from "@/types/database";

const MAX_AMOUNT_CENTS = 1_000_000_00; // $1,000,000

const entrySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  amountCents: z
    .number()
    .int()
    .positive("Amount must be greater than zero")
    .max(MAX_AMOUNT_CENTS, "Amount is too large"),
  category: z.enum(
    CATEGORIES.map((c) => c.value) as [Category, ...Category[]],
  ),
  notes: z.string().trim().max(500).optional().nullable(),
  trigger: z
    .enum(TRIGGERS.map((t) => t.value) as [Trigger, ...Trigger[]])
    .optional()
    .nullable(),
  entryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

export type ActionResult = {
  error?: string;
  success?: boolean;
  unlockedAchievements?: string[];
  unlockedTitles?: string[];
};

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return { supabase, user };
}

async function getProfile(userId: string): Promise<Profile> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  if (error || !data) throw new Error("Profile not found. Try signing out and back in.");
  return {
    ...data,
    currency: data.currency as Profile["currency"],
    theme: data.theme as Profile["theme"],
  };
}

function assertNotFutureDate(entryDate: string, timezone: string) {
  const today = todayInTimezone(timezone);
  if (entryDate > today) {
    throw new Error("Entry date cannot be in the future.");
  }
}

async function revalidateApp() {
  revalidatePath("/dashboard");
  revalidatePath("/history");
  revalidatePath("/analytics");
  revalidatePath("/goals");
  revalidatePath("/achievements");
}

async function runAchievementCheck(userId: string, timezone: string) {
  const supabase = await createClient();
  const { data: entries } = await supabase
    .from("entries")
    .select("amount_cents, entry_date, category")
    .eq("user_id", userId);
  return evaluateAchievements({
    userId,
    entries: (entries ?? []) as Pick<
      Entry,
      "amount_cents" | "entry_date" | "category"
    >[],
    timezone,
  });
}

export async function createEntry(input: {
  name: string;
  amountCents: number;
  category: Category;
  notes?: string | null;
  trigger?: Trigger | null;
  entryDate?: string;
}): Promise<ActionResult> {
  try {
    const parsed = entrySchema.parse(input);
    const { supabase, user } = await requireUser();
    const profile = await getProfile(user.id);
    const entryDate = parsed.entryDate ?? todayInTimezone(profile.timezone);
    assertNotFutureDate(entryDate, profile.timezone);

    const { data, error } = await supabase
      .from("entries")
      .insert({
        user_id: user.id,
        name: parsed.name,
        amount_cents: parsed.amountCents,
        category: parsed.category,
        notes: parsed.notes || null,
        trigger: parsed.trigger || null,
        entry_date: entryDate,
      })
      .select("id")
      .maybeSingle();

    if (error) return { error: error.message };
    if (!data) return { error: "Failed to create entry." };

    const unlocked = await runAchievementCheck(user.id, profile.timezone);
    await revalidateApp();
    return {
      success: true,
      unlockedAchievements: unlocked.ids,
      unlockedTitles: unlocked.titles,
    };
  } catch (e) {
    if (e instanceof z.ZodError) {
      return { error: e.issues[0]?.message ?? "Invalid input" };
    }
    return { error: e instanceof Error ? e.message : "Failed to create entry" };
  }
}

export async function updateEntry(
  id: string,
  input: {
    name: string;
    amountCents: number;
    category: Category;
    notes?: string | null;
    trigger?: Trigger | null;
    entryDate?: string;
  },
): Promise<ActionResult> {
  try {
    const parsed = entrySchema.parse(input);
    const { supabase, user } = await requireUser();
    const profile = await getProfile(user.id);

    const entryDate = parsed.entryDate ?? todayInTimezone(profile.timezone);
    assertNotFutureDate(entryDate, profile.timezone);

    const { data, error } = await supabase
      .from("entries")
      .update({
        name: parsed.name,
        amount_cents: parsed.amountCents,
        category: parsed.category,
        notes: parsed.notes || null,
        trigger: parsed.trigger || null,
        entry_date: entryDate,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();

    if (error) return { error: error.message };
    if (!data) return { error: "Entry not found." };

    await rebalanceGoalAllocations(supabase, user.id);
    const unlocked = await runAchievementCheck(user.id, profile.timezone);
    await revalidateApp();
    return {
      success: true,
      unlockedAchievements: unlocked.ids,
      unlockedTitles: unlocked.titles,
    };
  } catch (e) {
    if (e instanceof z.ZodError) {
      return { error: e.issues[0]?.message ?? "Invalid input" };
    }
    return { error: e instanceof Error ? e.message : "Failed to update entry" };
  }
}

export async function deleteEntry(id: string): Promise<ActionResult> {
  try {
    const { supabase, user } = await requireUser();
    const profile = await getProfile(user.id);

    const { data, error } = await supabase
      .from("entries")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();

    if (error) return { error: error.message };
    if (!data) return { error: "Entry not found." };

    await rebalanceGoalAllocations(supabase, user.id);
    await runAchievementCheck(user.id, profile.timezone);
    await revalidateApp();
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to delete entry" };
  }
}
