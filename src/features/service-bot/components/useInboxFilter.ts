"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import { INBOX_FILTERS } from "../lib/inbox-filter";

/** The picked filter, in the address so opening a conversation keeps it. */
export const useInboxFilter = () => useQueryState("show", parseAsStringLiteral(INBOX_FILTERS).withDefault("all"));
