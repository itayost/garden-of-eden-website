"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { UnsavedBar } from "@/components/admin/users/UnsavedBar";
import { GenderChoice } from "@/components/forms/GenderChoice";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BranchCheckboxGroup } from "@/features/branches/components/BranchCheckboxGroup";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { updateUserAction } from "@/lib/actions/admin-users";
import { israelToday } from "@/lib/utils/tasks";
import { getUserEditDefaults, userEditSchemaFor, type UserEditFormData } from "@/lib/validations/user-edit";
import type { BranchOption } from "@/types/branches";
import type { Profile } from "@/types/database";
import { POSITION_LABELS_HE, POSITIONS } from "@/types/player-stats";

interface UserEditFormProps {
  user: Profile;
  isAdmin: boolean;
  branches: BranchOption[];
  initialBranchIds: string[];
  /** Branches the trainer manages; empty unless the viewer is an Admin. */
  initialManagedBranchIds?: string[];
}

const FIELD = "h-11 lg:h-10";
const GRID = "grid items-start gap-x-4 gap-y-4 sm:grid-cols-2";
/** Radix has no empty option. */
const NO_POSITION = "none";

/** `next` in the order `before` had it, so a tick taken off and put back is no change. */
function inOrderOf(before: readonly string[], next: readonly string[]): string[] {
  return [...before.filter((id) => next.includes(id)), ...next.filter((id) => !before.includes(id))];
}

/**
 * A user's personal details, in one card per subject. Nothing is saved until
 * the bar at the bottom, shown once something changed. Role, account status,
 * the age group and the photo are saved in their own cards.
 */
export function UserEditForm({
  user,
  isAdmin,
  branches,
  initialBranchIds,
  initialManagedBranchIds = [],
}: UserEditFormProps) {
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const role = user.role ?? "trainee";
  const isTrainee = role === "trainee";

  const stored = useMemo(
    () => getUserEditDefaults(user, initialBranchIds, initialManagedBranchIds),
    [user, initialBranchIds, initialManagedBranchIds],
  );
  const form = useForm<UserEditFormData>({
    resolver: zodResolver(userEditSchemaFor(role)),
    defaultValues: stored,
    // The page keeps this form mounted, so it follows what other cards save
    // (the parent's phone and name are in the health card too) and keeps what
    // was typed here.
    values: stored,
    resetOptions: { keepDirtyValues: true },
  });
  const { isDirty, dirtyFields } = form.formState;
  const branchIds = form.watch("branch_ids") ?? [];

  const onSubmit = async (data: UserEditFormData) => {
    setSaving(true);
    try {
      // These are edited elsewhere as well: untouched ones are left out, so
      // they never overwrite a newer value with the one this form loaded.
      const result = await updateUserAction(user.id, {
        ...data,
        guardian_phone: dirtyFields.guardian_phone ? data.guardian_phone : undefined,
        guardian_name: dirtyFields.guardian_name ? data.guardian_name : undefined,
        position: dirtyFields.position ? data.position : undefined,
      });

      if ("error" in result) {
        const phoneError = result.fieldErrors?.phone?.[0];
        if (phoneError) form.setError("phone", { message: phoneError }, { shouldFocus: true });
        else toast.error(result.error);
        return;
      }

      // What was just saved is the new starting point.
      form.reset(form.getValues());
      toast.success(result.message ?? "הפרטים נשמרו");
      router.refresh();
    } catch {
      toast.error("שגיאה בעדכון המשתמש");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4 lg:gap-5">
        <PlayerCard title="פרטים">
          <div className={GRID}>
            <FormField
              control={form.control}
              name="full_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>שם מלא</FormLabel>
                  <FormControl>
                    <Input className={FIELD} {...field} disabled={saving} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="birthdate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>תאריך לידה</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      max={israelToday()}
                      className={FIELD}
                      {...field}
                      value={field.value || ""}
                      disabled={saving}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {/* How Hebrew text addresses a trainee. */}
            {isTrainee && (
              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>בן או בת</FormLabel>
                    <GenderChoice
                      compact
                      value={field.value}
                      onChange={field.onChange}
                      disabled={saving}
                      idPrefix="user-gender"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="club"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>מועדון / קבוצה</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="לדוגמה: מכבי חיפה"
                      className={FIELD}
                      {...field}
                      value={field.value || ""}
                      disabled={saving}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {isTrainee && (
              <FormField
                control={form.control}
                name="position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>עמדה</FormLabel>
                    <Select
                      dir="rtl"
                      value={field.value || NO_POSITION}
                      onValueChange={(next) => field.onChange(next === NO_POSITION ? "" : next)}
                      disabled={saving}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full data-[size=default]:h-11 lg:data-[size=default]:h-10">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={NO_POSITION}>ללא עמדה</SelectItem>
                        {POSITIONS.map((position) => (
                          <SelectItem key={position} value={position}>
                            {POSITION_LABELS_HE[position]} ({position})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </div>
        </PlayerCard>

        <PlayerCard title={isTrainee ? "טלפונים" : "טלפון"}>
          <div className={GRID}>
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{isTrainee ? "הטלפון של השחקן" : "טלפון"}</FormLabel>
                  <FormControl>
                    <PhoneInput {...field} value={field.value || ""} disabled={saving} />
                  </FormControl>
                  <FormDescription className="text-[13px]">
                    המספר שאיתו נכנסים לאתר. מספר חדש כאן הוא גם מספר הכניסה החדש.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {isTrainee && (
              <div className="flex min-w-0 flex-col gap-4">
                <FormField
                  control={form.control}
                  name="guardian_phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>טלפון ההורה</FormLabel>
                      <FormControl>
                        <PhoneInput {...field} value={field.value || ""} disabled={saving} />
                      </FormControl>
                      <FormDescription className="text-[13px]">
                        לא חובה. אליו נשלחים הדוח השבועי ותזכורות המנוי.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="guardian_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>שם ההורה</FormLabel>
                      <FormControl>
                        <Input className={FIELD} {...field} value={field.value || ""} disabled={saving} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}
          </div>
        </PlayerCard>

        <PlayerCard title="סניפים">
          <FormField
            control={form.control}
            name="branch_ids"
            render={({ field }) => (
              <FormItem>
                <BranchCheckboxGroup
                  branches={branches}
                  value={field.value ?? []}
                  onChange={(next) => {
                    field.onChange(inOrderOf(initialBranchIds, next));
                    // A trainer cannot manage a branch they just left.
                    const managed = form.getValues("managed_branch_ids") ?? [];
                    form.setValue("managed_branch_ids", managed.filter((id) => next.includes(id)), { shouldDirty: true });
                  }}
                  disabled={saving}
                  idPrefix="edit-branch"
                />
                <FormDescription className="text-[13px]">
                  סניף אחד לפחות. מתאמן או מאמן בלי סניף אינו נראה לאיש מהצוות.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          {/* Which branches a trainer manages is an Admin's call. */}
          {isAdmin && role === "trainer" && branchIds.length > 0 && (
            <FormField
              control={form.control}
              name="managed_branch_ids"
              render={({ field }) => (
                <FormItem className="border-t pt-4">
                  <FormLabel>מנהל/ת סניף</FormLabel>
                  <BranchCheckboxGroup
                    branches={branches.filter((branch) => branchIds.includes(branch.id))}
                    value={field.value ?? []}
                    onChange={(next) => field.onChange(inOrderOf(initialManagedBranchIds, next))}
                    disabled={saving}
                    idPrefix="edit-managed-branch"
                  />
                  <FormDescription className="text-[13px]">
                    מנהל/ת סניף יכול/ה לבטל, להאריך ולתקן מסלולים ולטפל בהזמנות של הסניף, כמו מנהל.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </PlayerCard>

        {isDirty && (
          <UnsavedBar
            saving={saving}
            onCancel={() => form.reset(stored, { keepDirtyValues: false })}
            className="sticky bottom-3 z-20 shadow-[0_8px_24px_rgba(10,31,10,0.12)]"
          />
        )}
      </form>
    </Form>
  );
}

function PhoneInput(props: React.ComponentProps<"input">) {
  return (
    <Input type="tel" inputMode="tel" placeholder="0501234567" dir="ltr" className={`${FIELD} text-right`} {...props} />
  );
}
