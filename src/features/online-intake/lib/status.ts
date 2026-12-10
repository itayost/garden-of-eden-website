/** Where a trainee's intake stands, from its row (null when not sent). */
export type IntakeStatus = "not_sent" | "waiting_doctor" | "ready";

export function intakeStatus(row: { doctor_reasons: readonly string[]; doctor_cleared_at: string | null } | null): IntakeStatus {
  if (row === null) return "not_sent";
  return row.doctor_reasons.length > 0 && row.doctor_cleared_at === null ? "waiting_doctor" : "ready";
}

/** The longest note a staff member may leave with the doctor's clearance (the column's CHECK). */
export const CLEARANCE_NOTE_MAX = 500;

/**
 * Who may record the doctor's clearance (owner, 2026-12-10): an Admin, or a
 * staff member of an online branch the trainee belongs to. An in-person
 * coach of a hybrid trainee reads the intake but does not lift the hold.
 */
export function mayMarkClearance(
  role: string,
  callerBranchIds: readonly string[],
  traineeOnlineBranchIds: readonly string[],
): boolean {
  if (role === "admin") return true;
  return traineeOnlineBranchIds.some((id) => callerBranchIds.includes(id));
}
