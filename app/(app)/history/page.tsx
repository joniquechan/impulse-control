import { EntryList } from "@/components/entries/entry-list";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { getEntries, getProfile } from "@/lib/data";
import type { Currency } from "@/lib/constants";

export default async function HistoryPage() {
  const [profile, entries] = await Promise.all([getProfile(), getEntries()]);
  const currency = (profile?.currency ?? "USD") as Currency;

  return (
    <div>
      <PageHeader
        title="History"
        description="Every purchase you chose not to make."
      />
      {entries.length === 0 ? (
        <EmptyState
          title="No entries yet"
          description="Resisted impulses will show up here in chronological order."
        />
      ) : (
        <EntryList entries={entries} currency={currency} />
      )}
    </div>
  );
}
