type Json = Record<string, unknown>;
const isObject = (value: unknown): value is Json => typeof value === "object" && value !== null;
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Whether a Page webhook says a form got a new lead. Pure. */
export function hasNewLead(payload: unknown): boolean {
  if (!isObject(payload) || payload.object !== "page") return false;
  return asArray(payload.entry).some((entry) =>
    asArray(isObject(entry) ? entry.changes : null).some((change) => isObject(change) && change.field === "leadgen"),
  );
}
