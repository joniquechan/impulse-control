import { GoalsManager } from "@/components/goals/goals-manager";
import { PageHeader } from "@/components/shared/page-header";
import { getEntries, getGoals, getProfile } from "@/lib/data";
import { sumAllocated } from "@/lib/stats";
import type { Currency } from "@/lib/constants";

export default async function GoalsPage() {
  const [profile, entries, goals] = await Promise.all([
    getProfile(),
    getEntries(),
    getGoals(),
  ]);
  const currency = (profile?.currency ?? "USD") as Currency;
  const totalSaved = entries.reduce((s, e) => s + e.amount_cents, 0);
  const unallocatedCents = Math.max(0, totalSaved - sumAllocated(goals));

  return (
    <div>
      <PageHeader
        title="Goals"
        description="Earmark saved money toward something that matters."
      />
      <GoalsManager
        goals={goals}
        currency={currency}
        unallocatedCents={unallocatedCents}
      />
    </div>
  );
}
