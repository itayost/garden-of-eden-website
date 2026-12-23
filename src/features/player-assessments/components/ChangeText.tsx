import { CHANGE_TONE_CLASS, valueChange } from "../lib/value-change";

/** How a test moved against the one before; nothing while either is missing. */
export function ChangeText({ field, before, now }: { field: string; before: number | null; now: number | null }) {
  const change = valueChange(field, before, now);
  return change && <span className={`whitespace-nowrap text-[13.5px] ${CHANGE_TONE_CLASS[change.tone]}`}>{change.text}</span>;
}
