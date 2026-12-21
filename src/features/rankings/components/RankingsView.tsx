"use client";

import { useState, useTransition, useRef } from "react";
import dynamic from "next/dynamic";
import { Card, CardContent } from "@/components/ui/card";
import { CardIcon, PageHeader } from "@/components/dashboard/home-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Users, RefreshCw } from "lucide-react";
import { AgeGroupFilter } from "./AgeGroupFilter";
import { BranchFilter } from "./BranchFilter";
import type { BranchOption } from "@/types/branches";
import { CategoryLeaderCards } from "./CategoryLeaderCards";
import { LeaderboardTable } from "./LeaderboardTable";
import { GroupStatisticsCard } from "./GroupStatisticsCard";
import { CategoryMetricBreakdown } from "./CategoryMetricBreakdown";
import { RANKING_CATEGORIES } from "../lib/config/categories";

const DistributionChart = dynamic(
  () => import("./DistributionChart").then((m) => m.DistributionChart),
  {
    ssr: false,
    loading: () => (
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-[250px] w-full" />
        </CardContent>
      </Card>
    ),
  }
);
import type { RankingsData } from "../lib/actions/get-rankings";
import type { RankingCategory } from "../types";
import { getRankingsData } from "../lib/actions/get-rankings";

interface RankingsViewProps {
  initialData: RankingsData;
  currentUserId?: string;
  /** Is the current user a trainee (vs admin/trainer)? */
  isTrainee?: boolean;
  /** Trainee's own age group ID (for restricting view) */
  userAgeGroupId?: string | null;
  /** Trainee's own age group label in Hebrew */
  userAgeGroupLabel?: string | null;
  /** Branches this viewer may pick. A trainee gets their own branches only. */
  branchOptions: BranchOption[];
  /** Staff may also rank the whole academy. */
  showAllBranchesOption: boolean;
}

export function RankingsView({
  initialData,
  currentUserId,
  isTrainee = false,
  userAgeGroupLabel,
  branchOptions,
  showAllBranchesOption,
}: RankingsViewProps) {
  const [data, setData] = useState<RankingsData>(initialData);
  const [isPending, startTransition] = useTransition();
  // Track request ID to ignore stale responses from concurrent requests
  const requestIdRef = useRef(0);

  const handleAgeGroupChange = (ageGroupId: string) => {
    // Trainees can only view their own age group
    if (isTrainee) return;

    const currentRequestId = ++requestIdRef.current;
    startTransition(async () => {
      const newData = await getRankingsData(ageGroupId, data.selectedCategory, data.selectedBranch);
      // Only update if this is still the latest request
      if (currentRequestId === requestIdRef.current) {
        setData(newData);
      }
    });
  };

  const handleCategorySelect = (category: RankingCategory) => {
    const currentRequestId = ++requestIdRef.current;
    startTransition(async () => {
      const newData = await getRankingsData(data.selectedAgeGroup, category, data.selectedBranch);
      // Only update if this is still the latest request
      if (currentRequestId === requestIdRef.current) {
        setData(newData);
      }
    });
  };

  const handleBranchChange = (branchId: string) => {
    const currentRequestId = ++requestIdRef.current;
    startTransition(async () => {
      const newData = await getRankingsData(
        data.selectedAgeGroup,
        data.selectedCategory,
        branchId,
      );
      if (currentRequestId === requestIdRef.current) {
        setData(newData);
      }
    });
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader title="דירוג שחקנים" subtitle="השוואת ביצועים בין שחקנים לפי קטגוריות" />
        <div className="flex items-center gap-3">
          {isPending && (
            <span role="status">
              <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
              <span className="sr-only">טוען...</span>
            </span>
          )}
          {(branchOptions.length > 1 || showAllBranchesOption) && (
            <BranchFilter
              selectedBranch={data.selectedBranch}
              options={branchOptions}
              showAllOption={showAllBranchesOption}
              onBranchChange={handleBranchChange}
            />
          )}
          {isTrainee ? (
            // Trainees see only their age group (no filter control)
            <span className="inline-flex items-center gap-1 rounded-full bg-chip px-3 py-1 text-sm font-bold text-forest">
              <Users className="h-3.5 w-3.5" />
              {userAgeGroupLabel || "קבוצת הגיל שלי"}
            </span>
          ) : (
            // Admin/trainers can filter by age group
            <AgeGroupFilter
              selectedAgeGroup={data.selectedAgeGroup}
              availableAgeGroups={data.availableAgeGroups}
              onAgeGroupChange={handleAgeGroupChange}
            />
          )}
        </div>
      </div>

      {/* Summary Badge */}
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full border border-forest/10 bg-card px-3 py-1 text-sm text-forest">
          <Users className="h-3.5 w-3.5" />
          {data.totalPlayers} שחקנים
        </span>
        {data.currentUserRank && (
          <span className="rounded-full bg-forest px-3 py-1 text-sm font-bold text-brand-lime tabular-nums">
            המיקום שלך: #{data.currentUserRank.rank}
          </span>
        )}
      </div>

      {/* No Data State */}
      {data.totalPlayers === 0 ? (
        <Card>
          <CardContent className="py-8 sm:py-12">
            <div className="flex flex-col items-center gap-3 text-center">
              <CardIcon icon={Trophy} />
              <div>
                <h3 className="text-base font-bold text-forest">אין נתונים עדיין</h3>
                <p className="text-sm text-muted-foreground">
                  הדירוג יתעדכן כאשר יהיו מבדקים בקבוצת הגיל שנבחרה
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Category Leader Cards */}
          <CategoryLeaderCards
            leaders={data.categoryLeaders}
            selectedCategory={data.selectedCategory}
            onCategorySelect={handleCategorySelect}
          />

          {/* Main Content Grid */}
          <div className="grid gap-3 lg:grid-cols-3">
            {/* Leaderboard - Takes 2 columns */}
            <div className="lg:col-span-2 space-y-3">
              <LeaderboardTable
                leaderboard={data.leaderboard}
                category={data.selectedCategory}
                currentUserId={currentUserId}
              />
              {/* Per-test breakdown: shows exactly which tests the category
                  aggregates (e.g. ניתור -> distance / height / each leg) with
                  the leader and the player's own standing per test. */}
              <CategoryMetricBreakdown
                categoryLabel={RANKING_CATEGORIES[data.selectedCategory].labelHe}
                breakdown={data.subMetricBreakdown}
              />
            </div>

            {/* Statistics - Takes 1 column (shown first on mobile) */}
            <div className="order-first lg:order-none space-y-3">
              <GroupStatisticsCard
                statistics={data.statistics}
                category={data.selectedCategory}
              />
              <DistributionChart
                distribution={data.distribution}
                category={data.selectedCategory}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
