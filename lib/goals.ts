import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

function isMissingRpc(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === "PGRST202" ||
    /Could not find the function/i.test(error.message ?? "") ||
    /function .* does not exist/i.test(error.message ?? "")
  );
}

/**
 * Pull goal allocations down until sum(allocated) <= sum(saved).
 * Prefers DB RPC; falls back to client-side LIFO clawback.
 */
export async function rebalanceGoalAllocations(
  supabase: Supabase,
  userId: string,
): Promise<void> {
  const { error } = await supabase.rpc("rebalance_goal_allocations", {
    p_user_id: userId,
  });

  if (!error) return;
  if (!isMissingRpc(error)) {
    // Still attempt client fallback so bookkeeping recovers
    await rebalanceGoalAllocationsClient(supabase, userId);
    throw new Error(error.message);
  }

  await rebalanceGoalAllocationsClient(supabase, userId);
}

async function rebalanceGoalAllocationsClient(
  supabase: Supabase,
  userId: string,
) {
  const [{ data: entries }, { data: goals }] = await Promise.all([
    supabase.from("entries").select("amount_cents").eq("user_id", userId),
    supabase
      .from("goals")
      .select("id, allocated_amount_cents, target_amount_cents, updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
  ]);

  const totalSaved = (entries ?? []).reduce((s, e) => s + e.amount_cents, 0);
  let excess =
    (goals ?? []).reduce((s, g) => s + g.allocated_amount_cents, 0) - totalSaved;

  if (excess <= 0 || !goals?.length) return;

  for (const goal of goals) {
    if (excess <= 0) break;
    if (goal.allocated_amount_cents <= 0) continue;

    const reduceBy = Math.min(goal.allocated_amount_cents, excess);
    const next = goal.allocated_amount_cents - reduceBy;
    excess -= reduceBy;

    const { error } = await supabase
      .from("goals")
      .update({
        allocated_amount_cents: next,
        is_completed: next >= goal.target_amount_cents,
      })
      .eq("id", goal.id)
      .eq("user_id", userId)
      .select("id")
      .maybeSingle();

    if (error) throw new Error(error.message);
  }
}

export async function allocateToGoalRpc(
  supabase: Supabase,
  goalId: string,
  amountCents: number,
): Promise<{ ok: true } | { ok: false; error: string; fallback?: boolean }> {
  const { error } = await supabase.rpc("allocate_to_goal", {
    p_goal_id: goalId,
    p_amount: amountCents,
  });

  if (!error) return { ok: true };
  if (isMissingRpc(error)) return { ok: false, error: error.message, fallback: true };
  return { ok: false, error: error.message };
}
