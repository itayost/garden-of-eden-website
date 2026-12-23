"use server";

import type { PlayerAssessment } from "@/types/assessment";
import { ASSESSMENT_LABELS_HE, ASSESSMENT_UNITS } from "@/types/assessment";
import type {
  RankingEntry,
  CategoryLeader,
  GroupStatistics,
  DistributionBin,
  RankingCategory,
  AgeGroupOption,
  SubMetricRanking,
} from "../../types";
import { RANKING_CATEGORIES } from "../config/categories";
import { ALL_BRANCHES } from "../config/branches";
import { createAdminClient } from "@/lib/supabase/admin";
import { readInChunks } from "@/lib/supabase/in-chunks";
import { listProfileIdsInBranches } from "@/features/branches/lib/memberships";
import { isValidUUID } from "@/lib/validations/common";
import {
  getLatestAssessmentPerUser,
  calculateRankings,
  calculateGroupStatistics,
  createDistributionBins,
  extractMetricValues,
  buildAgeGroupOptions,
} from "../utils/ranking-utils";
import { resolveAgeGroup, type AgeGroupProfile } from "@/lib/age-group-override";
import { getSubject } from "@/features/view-as/lib/subject";

// ===========================================
// TYPES
// ===========================================

export interface RankingsData {
  categoryLeaders: CategoryLeader[];
  leaderboard: RankingEntry[];
  statistics: GroupStatistics | null;
  distribution: DistributionBin[];
  totalPlayers: number;
  currentUserRank: RankingEntry | null;
  selectedCategory: RankingCategory;
  selectedAgeGroup: string;
  /** A branch id, or ALL_BRANCHES when ranking the whole academy. */
  selectedBranch: string;
  availableAgeGroups: AgeGroupOption[];
  /** Per-test breakdown of the selected category (for the expandable view). */
  subMetricBreakdown: SubMetricRanking[];
}

// ===========================================
// SERVER ACTIONS
// ===========================================

/**
 * Get rankings data for a specific age group and category
 */
export async function getRankingsData(
  ageGroupId: string = "all",
  category: RankingCategory = "sprint",
  branchId: string = ALL_BRANCHES,
): Promise<RankingsData> {
  // In a view as player the caller has no session of the player's
  // (src/features/view-as), so whose rankings these are is the subject.
  const subject = await getSubject();
  const user = subject ? { id: subject.userId } : null;

  // Nothing below the login gate should touch the service role: an
  // unauthenticated call gets the empty shape and no membership read.
  if (!user) return createEmptyRankingsData(category, ageGroupId, ALL_BRANCHES);

  // A branch slices the trainee set before anything is ranked. An unknown
  // branch, or one with no members, falls back to the whole academy so nobody
  // sees an empty page during rollout.
  let memberIds: string[] | null = null;
  if (branchId !== ALL_BRANCHES && isValidUUID(branchId)) {
    const ids = await listProfileIdsInBranches(createAdminClient(), [branchId]);
    memberIds = ids.length > 0 ? ids : null;
  }
  const effectiveBranch = memberIds === null ? ALL_BRANCHES : branchId;

  // Trainees cannot read each other's profiles under RLS (medical and parent
  // details live on the same row), so the ranked set is read with the service
  // role, past the login gate above, and only these ranking columns leave it.
  // A branch has more members than one request URL holds: a slice per request.
  const admin = createAdminClient();
  const { data: profiles, error: profilesError } = (await readInChunks(memberIds, "id", () =>
    admin
      .from("profiles")
      .select("id, full_name, birthdate, age_group_override, age_group_override_until")
      .eq("role", "trainee")
      // RLS used to hide soft-deleted trainees; the service role does not.
      .is("deleted_at", null)
      .order("id"),
  )) as {
    data: ({ id: string; full_name: string | null } & AgeGroupProfile)[] | null;
    error: Error | null;
  };

  if (profilesError) {
    console.error("Error fetching profiles:", profilesError);
    return createEmptyRankingsData(category, ageGroupId, effectiveBranch);
  }

  if (!profiles || profiles.length === 0) {
    return createEmptyRankingsData(category, ageGroupId, effectiveBranch);
  }

  // Build user names map and filter by age group
  const userNames = new Map<string, string>();
  const userAgeGroups = new Map<string, string>();
  const ageGroupCounts = new Map<string, number>();

  for (const profile of profiles) {
    userNames.set(profile.id, profile.full_name || "Unknown");
    const ageGroup = resolveAgeGroup(profile);
    const ageGroupKey = ageGroup?.id || "unknown";
    userAgeGroups.set(profile.id, ageGroupKey);

    // Count profiles per age group
    ageGroupCounts.set(ageGroupKey, (ageGroupCounts.get(ageGroupKey) || 0) + 1);
  }

  // Get filtered user IDs based on age group selection
  const filteredUserIds =
    ageGroupId === "all"
      ? profiles.map((p) => p.id)
      : profiles.filter((p) => userAgeGroups.get(p.id) === ageGroupId).map((p) => p.id);

  if (filteredUserIds.length === 0) {
    return createEmptyRankingsData(category, ageGroupId, effectiveBranch);
  }

  // Every ranked trainee's assessments, with the service role as the profiles
  // above: a trainer reads only their own branches' rows under RLS.
  const { data: assessments, error: assessmentsError } = (await readInChunks(filteredUserIds, "user_id", () =>
    admin.from("player_assessments").select("*").is("deleted_at", null).order("id"),
  )) as unknown as {
    data: PlayerAssessment[] | null;
    error: Error | null;
  };

  if (assessmentsError) {
    console.error("Error fetching assessments:", assessmentsError);
    return createEmptyRankingsData(category, ageGroupId, effectiveBranch);
  }

  if (!assessments || assessments.length === 0) {
    return createEmptyRankingsData(category, ageGroupId, effectiveBranch);
  }

  // Get latest assessment per user
  const latestAssessments = getLatestAssessmentPerUser(assessments);

  // Get category config
  const categoryConfig = RANKING_CATEGORIES[category];
  const metric = categoryConfig.primaryMetric;
  const lowerIsBetter = categoryConfig.lowerIsBetter;

  // Calculate rankings for selected category
  const leaderboard = calculateRankings(latestAssessments, userNames, metric, lowerIsBetter);

  // Add age group to each entry
  for (const entry of leaderboard) {
    entry.ageGroupId = userAgeGroups.get(entry.userId) || "unknown";
  }

  // Calculate category leaders for every category
  const categoryLeaders: CategoryLeader[] = [];

  for (const [catId, catConfig] of Object.entries(RANKING_CATEGORIES)) {
    const catRankings = calculateRankings(
      latestAssessments,
      userNames,
      catConfig.primaryMetric,
      catConfig.lowerIsBetter
    );

    categoryLeaders.push({
      category: catId as RankingCategory,
      categoryLabelHe: catConfig.labelHe,
      leader: catRankings.length > 0 ? catRankings[0] : null,
      totalPlayers: catRankings.length,
    });
  }

  // Calculate statistics and distribution for selected category
  const metricValues = extractMetricValues(latestAssessments, metric);
  const statistics = calculateGroupStatistics(metricValues);
  const distribution = createDistributionBins(metricValues, 8);

  // Per-test breakdown for the selected category, so players can see exactly
  // which test each category aggregates (e.g. ניתור -> distance / height /
  // right leg / left leg) along with the group leader, their own value, and
  // group stats for each individual test.
  const subMetricBreakdown: SubMetricRanking[] = categoryConfig.metrics.map((subMetric) => {
    const subRankings = calculateRankings(latestAssessments, userNames, subMetric, lowerIsBetter);
    for (const entry of subRankings) {
      entry.ageGroupId = userAgeGroups.get(entry.userId) || "unknown";
    }
    const subValues = extractMetricValues(latestAssessments, subMetric);

    return {
      metric: subMetric,
      labelHe: ASSESSMENT_LABELS_HE[subMetric] ?? subMetric,
      unit: ASSESSMENT_UNITS[subMetric] ?? "",
      lowerIsBetter,
      isPrimary: subMetric === metric,
      leader: subRankings.length > 0 ? subRankings[0] : null,
      currentUserEntry: user ? subRankings.find((entry) => entry.userId === user.id) ?? null : null,
      statistics: calculateGroupStatistics(subValues),
    };
  });

  // Find current user's rank
  let currentUserRank: RankingEntry | null = null;
  if (user) {
    currentUserRank = leaderboard.find((entry) => entry.userId === user.id) || null;
  }

  return {
    categoryLeaders,
    leaderboard,
    statistics,
    distribution,
    totalPlayers: latestAssessments.size,
    currentUserRank,
    selectedCategory: category,
    selectedAgeGroup: ageGroupId,
    selectedBranch: effectiveBranch,
    availableAgeGroups: buildAgeGroupOptions(ageGroupCounts),
    subMetricBreakdown,
  };
}

/**
 * Create empty rankings data structure
 */
function createEmptyRankingsData(
  category: RankingCategory,
  ageGroupId: string,
  branchId: string,
): RankingsData {
  return {
    categoryLeaders: Object.entries(RANKING_CATEGORIES).map(([catId, config]) => ({
      category: catId as RankingCategory,
      categoryLabelHe: config.labelHe,
      leader: null,
      totalPlayers: 0,
    })),
    leaderboard: [],
    statistics: null,
    distribution: [],
    totalPlayers: 0,
    currentUserRank: null,
    selectedCategory: category,
    selectedAgeGroup: ageGroupId,
    selectedBranch: branchId,
    availableAgeGroups: [{ id: "all", label: "כל הגילאים" }],
    subMetricBreakdown: [],
  };
}
