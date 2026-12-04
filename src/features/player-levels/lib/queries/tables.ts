/**
 * The level tables as the server code reads and writes them. The tables come
 * from migration 20261204130000_player_levels.sql; until `npm run db:types`
 * runs after it, these rows are typed here and the reads go through
 * `typedFrom()`. Server-only: the tables have no grants for the browser.
 */
import "server-only";

import { typedFrom } from "@/lib/supabase/helpers";
import type { Db } from "@/lib/attendance/read";

export type { LevelStatusRow, PointsKind, PointsRow } from "../types";

export const pointsTable = (db: Db) => typedFrom(db, "player_points");
export const statusTable = (db: Db) => typedFrom(db, "player_level_status");
export const weeksTable = (db: Db) => typedFrom(db, "player_level_weeks");
