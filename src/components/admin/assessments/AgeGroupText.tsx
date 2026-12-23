import {
  isAgeGroupOverrideActive,
  resolveAgeGroup,
  type AgeGroupProfile,
} from "@/lib/age-group-override";
import { shortDateYear } from "@/lib/utils/iso-date";

/** The trainee's age group in words, marked while a group staff set applies. */
export function AgeGroupText({ profile, missing = "לא הוגדר" }: { profile: AgeGroupProfile; missing?: string }) {
  const group = resolveAgeGroup(profile);
  if (!group) return <span className="text-muted-foreground">{missing}</span>;
  if (!isAgeGroupOverrideActive(profile)) return <span>{group.labelHe}</span>;
  return (
    <span title={`נקבע ידנית עד ${shortDateYear(profile.age_group_override_until!)}`}>{group.labelHe}, ידני</span>
  );
}
