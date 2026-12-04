/**
 * The last level this device showed, so a level-up is celebrated once.
 * A per-device convenience: storage may be missing or refuse, and then
 * nothing is celebrated.
 */
const KEY = "goe_level_seen";

export function readSeenLevel(): number | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    const value = raw === null ? Number.NaN : Number(raw);
    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function writeSeenLevel(level: number): void {
  try {
    window.localStorage.setItem(KEY, String(level));
  } catch {
    // Storage refused (private mode, blocked site data): nothing to keep.
  }
}
