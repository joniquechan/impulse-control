import {
  Coins,
  CupSoda,
  Flame,
  ListChecks,
  PiggyBank,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Achievement } from "@/types/database";

const ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  coins: Coins,
  "piggy-bank": PiggyBank,
  "cup-soda": CupSoda,
  "list-checks": ListChecks,
  flame: Flame,
  trophy: Trophy,
};

export function AchievementGrid({
  achievements,
  unlockedIds,
  unlockedAt,
}: {
  achievements: Achievement[];
  unlockedIds: Set<string>;
  unlockedAt: Record<string, string>;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {achievements.map((achievement) => {
        const unlocked = unlockedIds.has(achievement.id);
        const Icon = ICONS[achievement.icon] ?? Trophy;
        return (
          <Card
            key={achievement.id}
            className={cn(
              "transition-opacity",
              unlocked ? "border-primary/30 bg-primary/5" : "opacity-55 grayscale",
            )}
          >
            <CardContent className="flex gap-4 p-5">
              <div
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl",
                  unlocked ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="size-6" />
              </div>
              <div>
                <h3 className="font-semibold">{achievement.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {achievement.description}
                </p>
                <p className="mt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {unlocked
                    ? `Unlocked ${new Date(unlockedAt[achievement.id]).toLocaleDateString()}`
                    : "Locked"}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
