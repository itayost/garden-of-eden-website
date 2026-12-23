import { createClient } from "@/lib/supabase/server";
import { typedFrom } from "@/lib/supabase/helpers";
import { inferShiftPeriod, isSaturdayInIsrael } from "@/lib/utils/israel-time";
import { resolveTimestamp } from "@/lib/utils/resolve-timestamp";
import { MAX_SHIFT_HOURS } from "@/lib/constants/shifts";
import { pickClockInBranch } from "@/lib/branches/clock-in-branch";
import { isValidUUID } from "@/lib/validations/common";
import { isAccountBlocked } from "@/lib/auth/account-block";
import { getCurrentUser } from "@/lib/supabase/current-user";

interface SyncAction {
  type: "clock_in" | "clock_out";
  clientTimestamp: string;
  branchId?: string | null;
}

/**
 * POST /api/shifts/sync
 *
 * Processes queued shift actions (clock_in/clock_out) sent via
 * navigator.sendBeacon or Service Worker Background Sync.
 *
 * Body: { actions: SyncAction[] }
 * Auth: via Supabase session cookies (same-origin)
 */
export async function POST(request: Request) {
  const supabase = await createClient();

  const user = await getCurrentUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Verify trainer/admin role
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, is_active, deleted_at")
    .eq("id", user.id)
    .single();

  if (!profile || isAccountBlocked(profile) || (profile.role !== "trainer" && profile.role !== "admin")) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: { actions?: SyncAction[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const actions = body.actions;
  if (!Array.isArray(actions) || actions.length === 0) {
    return Response.json({ error: "No actions" }, { status: 400 });
  }

  const { data: membershipRows } = (await typedFrom(supabase, "profile_branches")
    .select("branch_id")
    .eq("profile_id", user.id)) as { data: { branch_id: string }[] | null };
  const ownBranchIds = (membershipRows ?? []).map((row) => row.branch_id);

  // Cap at 10 actions per request to prevent abuse
  const toProcess = actions.slice(0, 10);
  const results: { type: string; status: string; error?: string }[] = [];

  for (const action of toProcess) {
    if (action.type !== "clock_in" && action.type !== "clock_out") {
      results.push({ type: action.type, status: "error", error: "invalid_type" });
      continue;
    }

    const timestamp = resolveTimestamp(action.clientTimestamp);

    if ("error" in timestamp) {
      // Log expired action for admin notification
      await typedFrom(supabase, "failed_shift_syncs").insert({
        trainer_id: user.id,
        trainer_name: (profile.full_name as string) || "מאמן",
        action_type: action.type,
        client_timestamp: action.clientTimestamp,
        failure_reason: "expired",
      });
      results.push({ type: action.type, status: "expired" });
      continue;
    }

    if (action.type === "clock_in") {
      if (isSaturdayInIsrael()) {
        results.push({ type: "clock_in", status: "error", error: "saturday" });
        continue;
      }

      // Check for existing active shift
      const { data: existingShift } = await supabase
        .from("trainer_shifts")
        .select("id")
        .eq("trainer_id", user.id)
        .is("end_time", null)
        .maybeSingle();

      if (existingShift) {
        results.push({ type: "clock_in", status: "error", error: "already_active" });
        continue;
      }

      const requestedBranch =
        typeof action.branchId === "string" && isValidUUID(action.branchId)
          ? action.branchId
          : null;
      const pick = pickClockInBranch(ownBranchIds, requestedBranch);
      // A replayed clock-in must never be dropped over its branch: record it
      // without one rather than lose the hours.
      const branchId = pick.ok ? pick.branchId : null;

      // Classify from the resolved timestamp: these actions were queued
      // offline and are replaying now, so now() is the wrong clock to use.
      const { error: insertError } = await supabase
        .from("trainer_shifts")
        .insert({
          trainer_id: user.id,
          trainer_name: (profile.full_name as string) || "מאמן",
          start_time: timestamp.value,
          shift_period: inferShiftPeriod(new Date(timestamp.value)),
          branch_id: branchId,
        });

      if (insertError) {
        console.error("[shift-sync] Clock in error:", insertError);
        results.push({ type: "clock_in", status: "error", error: "db_error" });
      } else {
        results.push({ type: "clock_in", status: "ok" });
      }
    } else {
      // clock_out
      const { data: activeShift } = await supabase
        .from("trainer_shifts")
        .select("id, start_time")
        .eq("trainer_id", user.id)
        .is("end_time", null)
        .maybeSingle();

      if (!activeShift) {
        results.push({ type: "clock_out", status: "error", error: "no_active_shift" });
        continue;
      }

      const startTime = new Date(activeShift.start_time);
      const endTime = new Date(timestamp.value);
      const hoursDiff =
        (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
      const flagForReview = hoursDiff > MAX_SHIFT_HOURS;

      const { error: updateError } = await supabase
        .from("trainer_shifts")
        .update({
          end_time: timestamp.value,
          flagged_for_review: flagForReview,
        })
        .eq("id", activeShift.id);

      if (updateError) {
        console.error("[shift-sync] Clock out error:", updateError);
        results.push({ type: "clock_out", status: "error", error: "db_error" });
      } else {
        results.push({ type: "clock_out", status: "ok" });
      }
    }
  }

  return Response.json({ results });
}
