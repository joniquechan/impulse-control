"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { allocateToGoalRpc } from "@/lib/goals";
import { sumAllocated } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";
import type { Goal } from "@/types/database";

export type GoalActionResult = { error?: string; success?: boolean };

const goalSchema = z.object({
  name: z.string().trim().min(1).max(120),
  targetAmountCents: z
    .number()
    .int()
    .positive()
    .max(1_000_000_00, "Target is too large"),
});

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return { supabase, user };
}

async function getTotals(userId: string) {
  const supabase = await createClient();
  const [{ data: entries }, { data: goals }] = await Promise.all([
    supabase.from("entries").select("amount_cents").eq("user_id", userId),
    supabase
      .from("goals")
      .select("id, allocated_amount_cents")
      .eq("user_id", userId),
  ]);
  const totalSaved = (entries ?? []).reduce((s, e) => s + e.amount_cents, 0);
  const allocated = sumAllocated(goals ?? []);
  return {
    totalSaved,
    allocated,
    goals: (goals ?? []) as Pick<Goal, "id" | "allocated_amount_cents">[],
  };
}

async function allocateFallback(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  goalId: string,
  amountCents: number,
  expectedAllocated: number,
  target: number,
): Promise<GoalActionResult> {
  const { totalSaved, allocated } = await getTotals(userId);
  const unallocated = totalSaved - allocated;
  const roomOnGoal = target - expectedAllocated;
  const maxAllocatable = Math.min(unallocated, roomOnGoal);

  if (amountCents > maxAllocatable) {
    return {
      error: `You can allocate at most ${(maxAllocatable / 100).toFixed(2)} to this goal.`,
    };
  }

  const next = expectedAllocated + amountCents;

  // Optimistic lock: only succeed if allocation hasn't changed underneath us
  const { data, error } = await supabase
    .from("goals")
    .update({
      allocated_amount_cents: next,
      is_completed: next >= target,
    })
    .eq("id", goalId)
    .eq("user_id", userId)
    .eq("allocated_amount_cents", expectedAllocated)
    .select("id")
    .maybeSingle();

  if (error) return { error: error.message };
  if (!data) {
    return { error: "Allocation changed concurrently. Please try again." };
  }

  // Post-check: if somehow over-allocated, claw back
  const after = await getTotals(userId);
  if (after.allocated > after.totalSaved) {
    const { rebalanceGoalAllocations } = await import("@/lib/goals");
    await rebalanceGoalAllocations(supabase, userId);
    return { error: "Allocation exceeded savings and was rebalanced. Try a smaller amount." };
  }

  return { success: true };
}

export async function createGoal(input: {
  name: string;
  targetAmountCents: number;
}): Promise<GoalActionResult> {
  try {
    const parsed = goalSchema.parse(input);
    const { supabase, user } = await requireUser();

    const { data, error } = await supabase
      .from("goals")
      .insert({
        user_id: user.id,
        name: parsed.name,
        target_amount_cents: parsed.targetAmountCents,
      })
      .select("id")
      .maybeSingle();

    if (error) return { error: error.message };
    if (!data) return { error: "Failed to create goal." };

    revalidatePath("/goals");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (e) {
    if (e instanceof z.ZodError) {
      return { error: e.issues[0]?.message ?? "Invalid input" };
    }
    return { error: e instanceof Error ? e.message : "Failed to create goal" };
  }
}

export async function updateGoal(
  id: string,
  input: { name: string; targetAmountCents: number },
): Promise<GoalActionResult> {
  try {
    const parsed = goalSchema.parse(input);
    const { supabase, user } = await requireUser();

    const { data: existing } = await supabase
      .from("goals")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existing) return { error: "Goal not found" };

    if (parsed.targetAmountCents < existing.allocated_amount_cents) {
      return { error: "Target cannot be less than already allocated amount." };
    }

    const { data, error } = await supabase
      .from("goals")
      .update({
        name: parsed.name,
        target_amount_cents: parsed.targetAmountCents,
        is_completed:
          existing.allocated_amount_cents >= parsed.targetAmountCents,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();

    if (error) return { error: error.message };
    if (!data) return { error: "Goal not found." };

    revalidatePath("/goals");
    return { success: true };
  } catch (e) {
    if (e instanceof z.ZodError) {
      return { error: e.issues[0]?.message ?? "Invalid input" };
    }
    return { error: e instanceof Error ? e.message : "Failed to update goal" };
  }
}

export async function allocateToGoal(
  id: string,
  amountCents: number,
): Promise<GoalActionResult> {
  try {
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      return { error: "Allocation must be a positive amount." };
    }

    const { supabase, user } = await requireUser();
    const { data: goal } = await supabase
      .from("goals")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!goal) return { error: "Goal not found" };

    const rpc = await allocateToGoalRpc(supabase, id, amountCents);
    if (rpc.ok) {
      revalidatePath("/goals");
      revalidatePath("/dashboard");
      return { success: true };
    }

    if (rpc.fallback) {
      const result = await allocateFallback(
        supabase,
        user.id,
        id,
        amountCents,
        goal.allocated_amount_cents,
        goal.target_amount_cents,
      );
      if (result.success) {
        revalidatePath("/goals");
        revalidatePath("/dashboard");
      }
      return result;
    }

    return { error: rpc.error };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to allocate" };
  }
}

export async function deallocateFromGoal(
  id: string,
  amountCents: number,
): Promise<GoalActionResult> {
  try {
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      return { error: "Amount must be positive." };
    }

    const { supabase, user } = await requireUser();
    const { data: goal } = await supabase
      .from("goals")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!goal) return { error: "Goal not found" };

    if (amountCents > goal.allocated_amount_cents) {
      return {
        error: `You can return at most ${(goal.allocated_amount_cents / 100).toFixed(2)}.`,
      };
    }

    const next = goal.allocated_amount_cents - amountCents;
    const { data, error } = await supabase
      .from("goals")
      .update({
        allocated_amount_cents: next,
        is_completed: next >= goal.target_amount_cents,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("allocated_amount_cents", goal.allocated_amount_cents)
      .select("id")
      .maybeSingle();

    if (error) return { error: error.message };
    if (!data) {
      return { error: "Allocation changed concurrently. Please try again." };
    }

    revalidatePath("/goals");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to deallocate" };
  }
}

export async function deleteGoal(id: string): Promise<GoalActionResult> {
  try {
    const { supabase, user } = await requireUser();
    const { data, error } = await supabase
      .from("goals")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();

    if (error) return { error: error.message };
    if (!data) return { error: "Goal not found." };

    revalidatePath("/goals");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to delete goal" };
  }
}
