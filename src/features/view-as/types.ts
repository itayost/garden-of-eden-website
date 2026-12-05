export type PickerTone = "ok" | "warn" | "muted";

/** One Trainee in the view-as picker. */
export interface PickerRow {
  id: string;
  name: string;
  phone: string | null;
  /** The Trainee's branch names, comma separated; empty when none. */
  branches: string;
  ageGroup: string | null;
  plan: { label: string; tone: PickerTone };
}
