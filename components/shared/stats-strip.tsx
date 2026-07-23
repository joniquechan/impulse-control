import { formatMoney } from "@/lib/money";
import type { Currency } from "@/lib/constants";
import type { DashboardStats } from "@/types/database";

const items: {
  key: keyof DashboardStats;
  label: string;
  format: "money" | "number";
}[] = [
  { key: "savedTodayCents", label: "Today", format: "money" },
  { key: "savedThisWeekCents", label: "This week", format: "money" },
  { key: "savedThisMonthCents", label: "This month", format: "money" },
  { key: "totalEntries", label: "Entries", format: "number" },
  { key: "currentStreak", label: "Streak", format: "number" },
];

export function StatsStrip({
  stats,
  currency,
}: {
  stats: DashboardStats;
  currency: Currency;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => {
        const raw = stats[item.key];
        const value =
          item.format === "money"
            ? formatMoney(raw, currency)
            : item.key === "currentStreak"
              ? `${raw} day${raw === 1 ? "" : "s"}`
              : String(raw);

        return (
          <div
            key={item.key}
            className="rounded-2xl border border-border/60 bg-card/80 px-4 py-3 shadow-sm"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {item.label}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
          </div>
        );
      })}
    </div>
  );
}
