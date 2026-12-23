"use client";

import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { POSITION_FILTER_ALL } from "@/lib/admin/position-filter";
import { SUBMISSION_TABS } from "../lib/kinds";

const PARAMS = {
  tab: parseAsStringLiteral(SUBMISSION_TABS).withDefault("pre-workout"),
  q: parseAsString.withDefault(""),
  position: parseAsString.withDefault(POSITION_FILTER_ALL),
  from: parseAsString.withDefault(""),
  to: parseAsString.withDefault(""),
  /** Counted from 1, as people read it. */
  page: parseAsInteger.withDefault(1),
  /** The open form's id, or "first" / "last" of a page still to be read. */
  form: parseAsString,
};

/** What the address says is on the submissions screen. */
export const useSubmissionParams = () => useQueryStates(PARAMS);

export type SubmissionParams = ReturnType<typeof useSubmissionParams>;

/** Back to the start of the list: what a new filter does. */
export const FROM_THE_START = { page: null, form: null } as const;

/** Everything one tab narrowed by, dropped when another opens. */
export const NOTHING_NARROWED = { q: null, position: null, from: null, to: null, ...FROM_THE_START } as const;
