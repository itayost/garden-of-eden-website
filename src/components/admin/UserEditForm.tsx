"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateUserAction } from "@/lib/actions/admin-users";
import {
  userEditSchema,
  type UserEditFormData,
  getUserEditDefaults,
} from "@/lib/validations/user-edit";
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
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import type { Profile, UserRole } from "@/types/database";
import { BranchCheckboxGroup } from "@/features/branches/components/BranchCheckboxGroup";
import type { BranchOption } from "@/types/branches";
import { AgeGroupPicker } from "@/components/admin/users/AgeGroupPicker";
import { PlaysUpToggle } from "@/components/admin/users/PlaysUpToggle";
import { GenderChoice } from "@/components/forms/GenderChoice";

interface UserEditFormProps {
  user: Profile;
  currentUserRole: UserRole;
  branches: BranchOption[];
  initialBranchIds: string[];
  /** Branches the trainer manages; empty unless the viewer is an Admin. */
  initialManagedBranchIds?: string[];
}

export function UserEditForm({
  user,
  currentUserRole,
  branches,
  initialBranchIds,
  initialManagedBranchIds = [],
}: UserEditFormProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const form = useForm<UserEditFormData>({
    resolver: zodResolver(userEditSchema),
    defaultValues: getUserEditDefaults(user, initialBranchIds, initialManagedBranchIds),
  });

  const onSubmit = async (data: UserEditFormData) => {
    setLoading(true);

    try {
      // The health card edits the same column, so an untouched parent phone
      // is left out and cannot overwrite a newer number with the one this
      // form loaded.
      const payload = form.formState.dirtyFields.guardian_phone
        ? data
        : { ...data, guardian_phone: undefined };
      const result = await updateUserAction(user.id, payload);

      if ("error" in result) {
        toast.error(result.error);
        return;
      }

      // What was just saved is the new starting point.
      form.reset(form.getValues());
      if (result.message) {
        toast.info(result.message);
      } else {
        toast.success("המשתמש עודכן בהצלחה!");
      }
      router.refresh();
    } catch {
      toast.error("שגיאה בעדכון המשתמש");
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = currentUserRole === "admin";
  // The age group's end date comes from the saved birthdate, so the picker
  // waits while the field holds an unsaved edit.
  const isBirthdateEdited = (form.watch("birthdate") || "") !== (user.birthdate || "");

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Full Name */}
        <FormField
          control={form.control}
          name="full_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>שם מלא</FormLabel>
              <FormControl>
                <Input placeholder="הזן שם מלא" {...field} disabled={loading} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Phone */}
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>טלפון</FormLabel>
              <FormControl>
                <Input
                  type="tel"
                  inputMode="tel"
                  placeholder="0501234567"
                  dir="ltr"
                  className="text-right"
                  {...field}
                  value={field.value || ""}
                  disabled={loading}
                />
              </FormControl>
              <FormDescription>פורמט: 0501234567</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Birthdate */}
        <FormField
          control={form.control}
          name="birthdate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>תאריך לידה</FormLabel>
              <FormControl>
                <Input
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  {...field}
                  value={field.value || ""}
                  disabled={loading}
                />
              </FormControl>
              <FormMessage />
              {user.role === "trainee" && (
                <AgeGroupPicker
                  userId={user.id}
                  profile={{
                    birthdate: user.birthdate,
                    age_group_override: user.age_group_override,
                    age_group_override_until: user.age_group_override_until,
                  }}
                  isBirthdateEdited={isBirthdateEdited}
                />
              )}
              {user.role === "trainee" && <PlaysUpToggle userId={user.id} playsUp={user.plays_up} />}
            </FormItem>
          )}
        />

        {/* Gender: how Hebrew text addresses a trainee */}
        {form.watch("role") === "trainee" && (
          <FormField
            control={form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>בן או בת</FormLabel>
                <FormControl>
                  <GenderChoice
                    value={field.value}
                    onChange={field.onChange}
                    disabled={loading}
                    idPrefix="user-gender"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {/* Parent phone: the weekly report and the plan reminders reach it */}
        {form.watch("role") === "trainee" && (
          <FormField
            control={form.control}
            name="guardian_phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>טלפון הורה</FormLabel>
                <FormControl>
                  <Input
                    type="tel"
                    inputMode="tel"
                    placeholder="0501234567"
                    dir="ltr"
                    className="text-right"
                    {...field}
                    value={field.value || ""}
                    disabled={loading}
                  />
                </FormControl>
                <FormDescription>לא חובה. אליו נשלחים הדוח השבועי ותזכורות המנוי.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {/* Club */}
        <FormField
          control={form.control}
          name="club"
          render={({ field }) => (
            <FormItem>
              <FormLabel>מועדון / קבוצה</FormLabel>
              <FormControl>
                <Input
                  placeholder="לדוגמה: מכבי חיפה"
                  {...field}
                  value={field.value || ""}
                  disabled={loading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Branches */}
        <FormField
          control={form.control}
          name="branch_ids"
          render={({ field }) => (
            <FormItem>
              <FormLabel>סניפים</FormLabel>
              <FormControl>
                <BranchCheckboxGroup
                  branches={branches}
                  value={field.value ?? []}
                  onChange={(next) => {
                    field.onChange(next);
                    // A trainer cannot manage a branch they just left.
                    const managed = form.getValues("managed_branch_ids") ?? [];
                    form.setValue("managed_branch_ids", managed.filter((id) => next.includes(id)));
                  }}
                  disabled={loading}
                  idPrefix="edit-branch"
                />
              </FormControl>
              <FormDescription>סניף אחד לפחות. מתאמן או מאמן בלי סניף אינו נראה לאיש מהצוות.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Branch manager (Admin only, trainers only) */}
        {isAdmin && form.watch("role") === "trainer" && (form.watch("branch_ids") ?? []).length > 0 && (
          <FormField
            control={form.control}
            name="managed_branch_ids"
            render={({ field }) => (
              <FormItem>
                <FormLabel>מנהל/ת סניף</FormLabel>
                <FormControl>
                  <BranchCheckboxGroup
                    branches={branches.filter((b) => (form.watch("branch_ids") ?? []).includes(b.id))}
                    value={field.value ?? []}
                    onChange={field.onChange}
                    disabled={loading}
                    idPrefix="edit-managed-branch"
                  />
                </FormControl>
                <FormDescription>
                  מנהל/ת סניף יכול/ה לבטל, להאריך ולתקן מסלולים ולטפל בהזמנות של הסניף, כמו מנהל.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {/* Role (Admin Only) */}
        {isAdmin && (
          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>תפקיד</FormLabel>
                <Select
                  onValueChange={(next) => {
                    field.onChange(next);
                    // Only a trainer manages a branch; the hidden field must not block the save.
                    if (next !== "trainer") form.setValue("managed_branch_ids", []);
                  }}
                  defaultValue={field.value}
                  disabled={loading}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="בחר תפקיד" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="trainee">מתאמן</SelectItem>
                    <SelectItem value="trainer">מאמן</SelectItem>
                    <SelectItem value="admin">מנהל</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>תפקיד המשתמש במערכת</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        {/* Is Active (Admin Only) */}
        {isAdmin && (
          <FormField
            control={form.control}
            name="is_active"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">חשבון פעיל</FormLabel>
                  <FormDescription>
                    כאשר מושבת, המשתמש לא יוכל להתחבר למערכת
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={loading}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        )}

        {/* Submit */}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
              שומר...
            </>
          ) : (
            <>
              <Save className="ml-2 h-4 w-4" />
              שמור שינויים
            </>
          )}
        </Button>
      </form>
    </Form>
  );
}
