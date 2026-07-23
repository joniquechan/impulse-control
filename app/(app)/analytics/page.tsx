import { AnalyticsCharts } from "@/components/analytics/analytics-charts";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { getEntries, getProfile } from "@/lib/data";
import { computeAnalytics } from "@/lib/stats";
import type { Currency } from "@/lib/constants";

export default async function AnalyticsPage() {
  const [profile, entries] = await Promise.all([getProfile(), getEntries()]);
  const currency = (profile?.currency ?? "USD") as Currency;
  const data = computeAnalytics(entries);

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Patterns in what you resist — and how much it adds up."
      />
      {entries.length === 0 ? (
        <EmptyState
          title="Not enough data yet"
          description="Log a few saves and your charts will light up here."
        />
      ) : (
        <AnalyticsCharts data={data} currency={currency} />
      )}
    </div>
  );
}
