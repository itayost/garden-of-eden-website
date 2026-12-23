"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { readAllPages } from "@/lib/supabase/in-chunks";
import { typedFrom } from "@/lib/supabase/helpers";
import { verifyAdminOrTrainer } from "@/lib/actions/shared";
import { isValidUUID } from "@/lib/validations/common";
import {
  isEquipmentKind,
  isExerciseLevel,
  isMovementPattern,
  orderCategories,
  searchTerm,
} from "@/features/workouts/lib/exercise-options";
import {
  EXERCISE_SELECT,
  mapExercise,
  type RawWorkoutExercise,
} from "@/features/workouts/lib/exercise-row";
import { normalizeCategoryName } from "@/features/workouts/lib/grid-utils";
import {
  EXERCISES_PAGE_SIZE,
  UNLINKED_EQUIPMENT_FILTER,
  type ExerciseFilters,
  type ExercisePage,
} from "@/features/workouts/lib/types";

/** Below this, a machine-name lookup matches too much to be worth a query. */
const MIN_EQUIPMENT_SEARCH_LENGTH = 2;

type AdminClient = ReturnType<typeof createAdminClient>;

/**
 * Equipment ids whose Hebrew name matches the search term. Used to widen the
 * exercise search across the FK without an inner join.
 */
async function findEquipmentIdsByName(adminClient: AdminClient, term: string): Promise<string[]> {
  const { data, error } = (await typedFrom(adminClient, "equipment")
    .select("id")
    .ilike("name_he", `%${term}%`)
    .limit(200)) as { data: { id: string }[] | null; error: unknown };

  if (error) {
    console.error("findEquipmentIdsByName error:", error);
    return [];
  }

  return (data ?? []).map((row) => row.id).filter(isValidUUID);
}

/**
 * The search as one PostgREST `or` filter, or null when nothing is searched.
 * Searching a machine's name must find the exercises on it: a filter on the
 * embed would narrow the embed and not the rows, and an inner join would drop
 * every unlinked exercise, so the machine ids are resolved first.
 */
async function searchFilter(adminClient: AdminClient, search: string | undefined): Promise<string | null> {
  const term = searchTerm(search ?? "");
  if (!term) return null;
  const machineIds =
    term.length >= MIN_EQUIPMENT_SEARCH_LENGTH ? await findEquipmentIdsByName(adminClient, term) : [];
  return [
    `name_he.ilike.%${term}%`,
    `name_en.ilike.%${term}%`,
    // The original library's free text ("מוט אולימפי, כלוב"), no longer edited.
    `equipment.ilike.%${term}%`,
    ...(machineIds.length > 0 ? [`equipment_id.in.(${machineIds.join(",")})`] : []),
  ].join(",");
}

/** One page of the library, and how many exercises the filters leave in all. */
export async function listExercises(
  filters: ExerciseFilters,
  page: number,
): Promise<ExercisePage | { error: string }> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return { error: authError };

  const adminClient = createAdminClient();
  const search = await searchFilter(adminClient, filters.search);

  // Every filter but "without a video", which the two counts are split by.
  const read = (columns: string, options: { count: "exact"; head?: boolean }) => {
    let query = typedFrom(adminClient, "workout_exercises").select(columns, options);
    if (filters.mainCategory) query = query.eq("main_category", filters.mainCategory);
    if (isMovementPattern(filters.pattern)) query = query.eq("movement_pattern", filters.pattern);
    if (isEquipmentKind(filters.kind)) query = query.contains("equipment_kinds", [filters.kind]);
    if (filters.within) query = query.containedBy("equipment_kinds", filters.within.filter(isEquipmentKind));
    if (isExerciseLevel(filters.level)) query = query.eq("level", filters.level);
    if (filters.equipmentId === UNLINKED_EQUIPMENT_FILTER) query = query.is("equipment_id", null);
    else if (filters.equipmentId && isValidUUID(filters.equipmentId)) {
      query = query.eq("equipment_id", filters.equipmentId);
    }
    return search ? query.or(search) : query;
  };

  const from = Math.max(0, Math.trunc(page) || 0) * EXERCISES_PAGE_SIZE;
  const rowsQuery = read(EXERCISE_SELECT, { count: "exact" })
    .order("order_index")
    .order("id")
    .range(from, from + EXERCISES_PAGE_SIZE - 1);
  const countQuery = read("id", { count: "exact", head: true });

  // The page's own count is one of the two numbers; the other is a count alone.
  const [rowsResult, countResult] = (await Promise.all(
    filters.withoutVideo
      ? [rowsQuery.is("video_url", null), countQuery]
      : [rowsQuery, countQuery.is("video_url", null)],
  )) as [
    { data: RawWorkoutExercise[] | null; count: number | null; error: unknown },
    { count: number | null; error: unknown },
  ];

  const error = rowsResult.error ?? countResult.error;
  if (error) {
    console.error("listExercises query error:", error);
    return { error: "שגיאה בטעינת התרגילים" };
  }

  const [shown, other] = [rowsResult.count ?? 0, countResult.count ?? 0];
  return {
    rows: (rowsResult.data ?? []).map(mapExercise),
    total: filters.withoutVideo ? other : shown,
    withoutVideo: filters.withoutVideo ? shown : other,
  };
}

/**
 * The categories to offer: the library's own, then what staff added. The
 * column is free text, so what staff added belongs to the data.
 */
export async function listMainCategories(): Promise<string[]> {
  const { error: authError } = await verifyAdminOrTrainer();
  if (authError) return orderCategories([]);

  const adminClient = createAdminClient();
  const { data, error } = await readAllPages<{ main_category: string }>(() =>
    typedFrom(adminClient, "workout_exercises").select("main_category").order("id"),
  );

  if (error) console.error("listMainCategories query error:", error);
  return orderCategories(data.map((row) => normalizeCategoryName(row.main_category)).filter(Boolean));
}
