import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { readAllPages, readInChunks } from "@/lib/supabase/in-chunks";
import { createClient } from "@/lib/supabase/server";
import type { TrainerShiftReport } from "@/types/database";
import { reportTraineeIds } from "../report-view";
import type { PaginatedResult, SubmissionFilters, SubmissionQueryParams } from "../types";

async function filteredReports(filters: SubmissionFilters) {
  const supabase = await createClient();
  return (options?: { count: "exact" }) => {
    let query = typedFrom(supabase, "trainer_shift_reports")
      .select("*", options)
      .order("report_date", { ascending: false })
      .order("id");
    if (filters.search) query = query.ilike("trainer_name", `%${filters.search}%`);
    if (filters.startDate) query = query.gte("report_date", filters.startDate);
    if (filters.endDate) query = query.lte("report_date", filters.endDate);
    return query;
  };
}

/**
 * Names of the trainees the reports mention. Read with the service role: a
 * trainer may read the report but not its trainees' profiles under RLS. Only
 * the id and the name are read.
 */
export async function traineeNamesOf(reports: readonly TrainerShiftReport[]): Promise<Record<string, string>> {
  const { data } = await readInChunks<{ id: string; full_name: string | null }>(reportTraineeIds(reports), "id", () =>
    createAdminClient().from("profiles").select("id, full_name").order("id"),
  );
  return Object.fromEntries(data.map((trainee) => [trainee.id, trainee.full_name || "ללא שם"]));
}

export async function shiftReportsPage(params: SubmissionQueryParams): Promise<PaginatedResult<TrainerShiftReport>> {
  const from = params.page * params.pageSize;
  const query = await filteredReports(params);
  const { data, count } = (await query({ count: "exact" }).range(from, from + params.pageSize - 1)) as {
    data: TrainerShiftReport[] | null;
    count: number | null;
  };
  return { items: data ?? [], total: count ?? 0 };
}

/** Every report the filters match. A failed read throws: a short export must not pass as whole. */
export async function allShiftReports(filters: SubmissionFilters): Promise<TrainerShiftReport[]> {
  const query = await filteredReports(filters);
  const { data, error } = await readAllPages<TrainerShiftReport>(() => query());
  if (error) throw new Error(`Shift report export read failed: ${error.message}`);
  return data;
}

/** One report opened by its address. */
export async function shiftReportById(id: string): Promise<TrainerShiftReport | null> {
  const { data } = (await typedFrom(await createClient(), "trainer_shift_reports")
    .select("*")
    .eq("id", id)
    .maybeSingle()) as { data: TrainerShiftReport | null };
  return data;
}
