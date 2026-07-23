import Link from "next/link";
import { format, parseISO } from "date-fns";
import { PiggyBankHero } from "@/components/piggy-bank/piggy-bank-hero";
import { QuickAddBar } from "@/components/entries/quick-add-bar";
import { EmptyState } from "@/components/shared/empty-state";
import { StatsStrip } from "@/components/shared/stats-strip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getEntries, getProfile } from "@/lib/data";
import { CATEGORIES } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { computeDashboardStats } from "@/lib/stats";
import type { Currency } from "@/lib/constants";

export default async function DashboardPage() {
  const [profile, entries] = await Promise.all([getProfile(), getEntries()]);
  const currency = (profile?.currency ?? "USD") as Currency;
  const timezone = profile?.timezone ?? "America/New_York";
  const stats = computeDashboardStats(entries, timezone);
  const recent = entries.slice(0, 5);

  return (
    <div className="space-y-10">
      <StatsStrip stats={stats} currency={currency} />

      <PiggyBankHero totalSavedCents={stats.totalSavedCents} currency={currency} />

      <QuickAddBar />

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Recent saves</h2>
            <p className="text-sm text-muted-foreground">
              Your latest resisted purchases.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/history">View all</Link>
          </Button>
        </div>

        {recent.length === 0 ? (
          <EmptyState
            title="Your piggy bank is empty"
            description="Tap a Quick Add button when you resist a purchase — every skip counts."
          />
        ) : (
          <ul className="space-y-2">
            {recent.map((entry) => (
              <li key={entry.id}>
                <Card>
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{entry.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(parseISO(entry.entry_date), "MMM d")} ·{" "}
                        {CATEGORIES.find((c) => c.value === entry.category)?.label}
                      </p>
                    </div>
                    <p className="shrink-0 font-semibold text-primary tabular-nums">
                      {formatMoney(entry.amount_cents, currency)}
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
