import "server-only";

import { cache } from "react";
import { visibleProfileIds } from "@/features/branches/lib/memberships";
import { assertTraineeInScope } from "@/lib/actions/shared/assert-trainee";
import { getBranchScopeAction } from "@/lib/actions/shared/branch-scope";
import { applyPositionFilter } from "@/lib/admin/apply-position-filter";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { newestFirst, readInChunks } from "@/lib/supabase/in-chunks";
import type { FormKind, FormRows } from "../kinds";
import type { PaginatedResult, SubmissionFilters, SubmissionQueryParams } from "../types";

/**
 * User ids the caller may see for these params, or null for no restriction.
 * Cached per request: the submissions page loads every tab at once.
 */
const visibleUserIdsFor = cache(
  async (branchId: string | undefined): Promise<{ ids: string[] | null } | { blocked: true }> => {
    const scopeResult = await getBranchScopeAction();
    if ("error" in scopeResult) return { blocked: true };
    const ids = await visibleProfileIds(createAdminClient(), scopeResult.data.scope, branchId);
    if (ids !== null && ids.length === 0) return { blocked: true };
    return { ids };
  },
);

interface FormList {
  table: "pre_workout_forms" | "post_workout_forms" | "nutrition_forms" | "mental_questionnaires";
  /**
   * The trainee embed, aliased `profile`: the position filter reads it, so it
   * must be `!inner` for the filter to drop forms rather than null the embed.
   */
  profile: string;
  /** Any other embed the tab shows. */
  extra?: string;
  /** Where the trainee's name is, for the search box. */
  nameColumn: "full_name" | "profile.full_name";
}

const LISTS: Record<FormKind, FormList> = {
  "pre-workout": {
    table: "pre_workout_forms",
    profile: "profile:profiles!inner(position)",
    nameColumn: "full_name",
  },
  "post-workout": {
    table: "post_workout_forms",
    profile: "profile:profiles!post_workout_forms_user_id_fkey!inner(position)",
    extra: "trainer:profiles!post_workout_forms_trainer_id_fkey(full_name)",
    nameColumn: "full_name",
  },
  nutrition: {
    table: "nutrition_forms",
    profile: "profile:profiles!nutrition_forms_user_id_fkey!inner(full_name, birthdate, position)",
    nameColumn: "profile.full_name",
  },
  mental: {
    table: "mental_questionnaires",
    profile: "profile:profiles!inner(position)",
    nameColumn: "full_name",
  },
};

const columnsOf = (list: FormList) => ["*", list.extra, list.profile].filter(Boolean).join(", ");

function filteredForms(list: FormList, filters: SubmissionFilters, columns: string, options?: { count: "exact" }) {
  let query = typedFrom(createAdminClient(), list.table).select(columns, options);
  if (filters.search) query = query.ilike(list.nameColumn, `%${filters.search}%`);
  if (filters.startDate) query = query.gte("submitted_at", filters.startDate);
  if (filters.endDate) query = query.lte("submitted_at", filters.endDate + "T23:59:59");
  return applyPositionFilter(query, "profile.position", filters.position);
}

/**
 * One page of a form list, newest first. Unrestricted (an admin), the
 * database pages it. A trainer's scope is more trainee ids than one request
 * URL holds, so the ids and times of the matching forms are read a slice of
 * trainees at a time, ordered here, and only the page is fetched whole.
 */
export async function formsPage<K extends FormKind>(
  kind: K,
  params: SubmissionQueryParams,
): Promise<PaginatedResult<FormRows[K]>> {
  type Row = FormRows[K];
  const list = LISTS[kind];
  const from = params.page * params.pageSize;

  const visible = await visibleUserIdsFor(params.branchId);
  if ("blocked" in visible) return { items: [], total: 0 };

  if (visible.ids === null) {
    const { data, count } = (await filteredForms(list, params, columnsOf(list), { count: "exact" })
      .order("submitted_at", { ascending: false })
      .range(from, from + params.pageSize - 1)) as { data: Row[] | null; count: number | null };
    return { items: data || [], total: count || 0 };
  }

  const { data: keys, error: keysError } = await readInChunks<{ id: string; submitted_at: string | null }>(
    visible.ids,
    "user_id",
    () => filteredForms(list, params, `id, submitted_at, ${list.profile}`).order("id"),
  );
  if (keysError) {
    console.error(`${list.table} page error:`, keysError);
    return { items: [], total: 0 };
  }

  const pageIds = [...keys]
    .sort(newestFirst("submitted_at"))
    .slice(from, from + params.pageSize)
    .map((key) => key.id);
  if (pageIds.length === 0) return { items: [], total: keys.length };

  const { data, error: pageError } = (await filteredForms(list, params, columnsOf(list)).in("id", pageIds)) as {
    data: Row[] | null;
    error: { message: string } | null;
  };
  if (pageError) {
    console.error(`${list.table} page error:`, pageError);
    return { items: [], total: 0 };
  }
  const byId = new Map((data ?? []).map((row) => [row.id, row]));
  return { items: pageIds.flatMap((id) => byId.get(id) ?? []), total: keys.length };
}

/** Every form the filters match, newest first. A failed read throws: a short export must not pass as whole. */
export async function allForms<K extends FormKind>(kind: K, filters: SubmissionFilters): Promise<FormRows[K][]> {
  const list = LISTS[kind];
  const visible = await visibleUserIdsFor(filters.branchId);
  if ("blocked" in visible) return [];
  const query = () => filteredForms(list, filters, columnsOf(list)).order("id");
  const { data, error } = await readInChunks<FormRows[K]>(visible.ids, "user_id", query);
  if (error) throw new Error(`${list.table} export read failed: ${error.message}`);
  return [...data].sort(newestFirst("submitted_at"));
}

/** One form opened by its address; null when it is not there or its trainee is outside the caller's branches. */
export async function formById<K extends FormKind>(kind: K, id: string): Promise<FormRows[K] | null> {
  const list = LISTS[kind];
  const { data } = (await typedFrom(createAdminClient(), list.table)
    .select(columnsOf(list))
    .eq("id", id)
    .maybeSingle()) as { data: FormRows[K] | null };
  if (!data || (await assertTraineeInScope(data.user_id)) !== null) return null;
  return data;
}
