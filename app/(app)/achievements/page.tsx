import { AchievementGrid } from "@/components/achievements/achievement-grid";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { getAchievementsWithUnlocks } from "@/lib/data";
import type { Achievement } from "@/types/database";

export default async function AchievementsPage() {
  const { achievements, unlockedIds, unlockedAt } =
    await getAchievementsWithUnlocks();

  return (
    <div>
      <PageHeader
        title="Achievements"
        description="Milestones for resisting well. Locked badges stay visible."
      />
      {achievements.length === 0 ? (
        <EmptyState
          title="Achievements not seeded"
          description="Run the Supabase migration to load the achievement catalog."
        />
      ) : (
        <AchievementGrid
          achievements={achievements as Achievement[]}
          unlockedIds={unlockedIds}
          unlockedAt={unlockedAt ?? {}}
        />
      )}
    </div>
  );
}
