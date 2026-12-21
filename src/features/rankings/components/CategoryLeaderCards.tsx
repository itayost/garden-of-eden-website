"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Crown, Zap, ArrowUp, Shuffle, Move, Target, Footprints } from "lucide-react";
import { cn } from "@/lib/utils";
import { ASSESSMENT_LABELS_HE, ASSESSMENT_UNITS } from "@/types/assessment";
import type { CategoryLeader, RankingCategory } from "../types";
import { RANKING_CATEGORIES } from "../lib/config/categories";

interface CategoryLeaderCardsProps {
  leaders: CategoryLeader[];
  selectedCategory: RankingCategory;
  onCategorySelect: (category: RankingCategory) => void;
}

const CATEGORY_ICONS: Record<RankingCategory, typeof Zap> = {
  sprint: Zap,
  jump: ArrowUp,
  agility: Shuffle,
  flexibility: Move,
  power: Target,
  dribbling: Footprints,
};

export function CategoryLeaderCards({
  leaders,
  selectedCategory,
  onCategorySelect,
}: CategoryLeaderCardsProps) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
      {leaders.map((leader) => {
        const Icon = CATEGORY_ICONS[leader.category];
        const config = RANKING_CATEGORIES[leader.category];
        const isSelected = selectedCategory === leader.category;

        return (
          <button
            key={leader.category}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onCategorySelect(leader.category)}
            className="min-w-[130px] sm:min-w-0 rounded-xl text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Card
              className={cn(
                "h-full cursor-pointer gap-0 py-0 text-forest transition-colors hover:bg-forest/5",
                isSelected && "border-forest ring-2 ring-forest/20"
              )}
            >
              <CardHeader className="gap-1 p-3 pb-2 sm:p-4 sm:pb-2">
                <div className="flex items-center justify-between">
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-8 items-center justify-center rounded-lg",
                      isSelected ? "bg-forest text-brand-lime" : "bg-chip text-forest",
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  {isSelected && (
                    <span className="rounded-full bg-chip px-2 py-0.5 text-xs font-bold">נבחר</span>
                  )}
                </div>
                <CardTitle className="text-sm font-bold">{config.labelHe}</CardTitle>
                <p className="text-[10px] leading-tight text-muted-foreground">
                  {ASSESSMENT_LABELS_HE[config.primaryMetric] ?? config.labelHe}
                </p>
              </CardHeader>
              <CardContent className="px-3 pb-3 pt-1 sm:px-4 sm:pb-4">
                {leader.leader ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Crown className="h-4 w-4 text-gold" />
                      <span className="font-medium text-sm truncate">
                        {leader.leader.userName}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {(leader.leader.metricValue ?? 0).toFixed(2)}{" "}
                      {ASSESSMENT_UNITS[config.primaryMetric] ?? "ס״מ"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {leader.totalPlayers} משתתפים
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground py-2">
                    אין נתונים
                  </div>
                )}
              </CardContent>
            </Card>
          </button>
        );
      })}
    </div>
  );
}
