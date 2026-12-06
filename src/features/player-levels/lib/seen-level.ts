/**
 * The last level this device showed, so a level-up is celebrated once.
 * A per-device convenience: storage may be missing or refuse, and then
 * nothing is celebrated.
 */
/** One key per Trainee: siblings sharing a phone each keep their own level. */
const keyFor = (traineeId: string) => `goe_level_seen_${traineeId}`;

export function readSeenLevel(traineeId: string): number | null {
  try {
    const raw = window.localStorage.getItem(keyFor(traineeId));
    const value = raw === null ? Number.NaN : Number(raw);
    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function writeSeenLevel(traineeId: string, level: number): void {
  try {
    window.localStorage.setItem(keyFor(traineeId), String(level));
  } catch {
    // Storage refused (private mode, blocked site data): nothing to keep.
  }
}
