"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { setAgeGroupOverride } from "@/lib/actions/admin-age-group-override";
import {
  isAgeGroupOverrideActive,
  resolveAgeGroup,
  type AgeGroupProfile,
} from "@/lib/age-group-override";
import { AGE_GROUPS, getAgeGroup } from "@/types/assessment";

interface AgeGroupPickerProps {
  userId: string;
  profile: AgeGroupProfile;
}

/** YYYY-MM-DD as DD.MM.YYYY. */
function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}.${month}.${year}`;
}

/**
 * The trainee's age group, from the saved birthdate. Picking another group
 * moves him there until his next birthday; it saves at once.
 */
export function AgeGroupPicker({ userId, profile }: AgeGroupPickerProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const byAge = getAgeGroup(profile.birthdate);
  const current = resolveAgeGroup(profile);
  const isManual = isAgeGroupOverrideActive(profile);
  const isLocked = !profile.birthdate;

  const apply = (groupId: string | null) => {
    startTransition(async () => {
      const result = await setAgeGroupOverride(userId, groupId);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(
        result.until ? `קבוצת הגיל עודכנה עד ${formatDate(result.until)}` : "חזר לקבוצה לפי גיל"
      );
      router.refresh();
    });
  };

  const pick = (groupId: string) => {
    if (groupId === current?.id) return;
    apply(groupId === byAge?.id ? null : groupId);
  };

  return (
    <div className="space-y-2.5" aria-busy={pending}>
        <div
          role="group"
          aria-label="קבוצת גיל"
          className={cn("flex gap-0.5 rounded-xl border p-[3px] transition-opacity", pending && "opacity-60")}
        >
          {AGE_GROUPS.map((group) => {
            const isCurrent = group.id === current?.id;
            const isAgeHome = isManual && group.id === byAge?.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => pick(group.id)}
                disabled={isLocked || pending}
                aria-pressed={isCurrent}
                title={isAgeHome ? `${group.labelHe} (לפי גיל)` : group.labelHe}
                className={cn(
                  "h-10 min-w-0 flex-1 rounded-[9px] border text-[13.5px] font-semibold tabular-nums transition-colors lg:h-9",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                  "disabled:cursor-not-allowed",
                  isCurrent
                    ? "border-transparent bg-forest font-bold text-brand-lime"
                    : "border-transparent text-muted-foreground enabled:hover:bg-chip/60 enabled:hover:text-foreground",
                  isAgeHome && "border-dashed border-muted-foreground/60 text-foreground",
                  isLocked && !isCurrent && "opacity-50"
                )}
              >
                {group.label}
              </button>
            );
          })}
        </div>

      <p className="text-sm text-muted-foreground">
        {!profile.birthdate ? (
          "יש להזין ולשמור תאריך לידה כדי לקבוע קבוצת גיל."
        ) : isManual && byAge ? (
          <>
            נקבע ידנית עד {formatDate(profile.age_group_override_until!)}. לפי גיל: {byAge.label}.{" "}
            <button
              type="button"
              onClick={() => apply(null)}
              disabled={pending}
              className="font-medium text-foreground underline underline-offset-4 hover:text-primary disabled:opacity-50"
            >
              חזרה לפי גיל
            </button>
          </>
        ) : (
          "לפי תאריך הלידה. קבוצה אחרת שתיבחר תישאר עד יום ההולדת הבא."
        )}
      </p>
    </div>
  );
}
