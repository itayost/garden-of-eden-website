import type { NutritionForm, PostWorkoutForm } from "@/types/database";

export type PostWorkoutWithTrainer = PostWorkoutForm & {
  trainer: { full_name: string } | null;
};

export type NutritionFormWithProfile = NutritionForm & {
  profile: { full_name: string; birthdate: string | null } | null;
};

export interface MentalQuestionnaire {
  id: string;
  user_id: string;
  full_name: string;
  last_session_conclusion: string | null;
  mental_insight: string | null;
  tool_to_take: string | null;
  wants_more_zoom: boolean | null;
  zoom_feeling: string | null;
  wants_one_on_one: boolean | null;
  submitted_at: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
}

/** What narrows a list; every field is left out when it narrows nothing. */
export interface SubmissionFilters {
  search?: string;
  startDate?: string;
  endDate?: string;
  position?: string;
  branchId?: string;
}

export interface SubmissionQueryParams extends SubmissionFilters {
  page: number;
  pageSize: number;
}

/** Rows a page, on the server's first page and on the ones asked for later. */
export const SUBMISSIONS_PAGE_SIZE = 20;
