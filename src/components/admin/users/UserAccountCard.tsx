"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { updateUserAccountAction } from "@/lib/actions/admin-users";
import type { UserAccountData } from "@/lib/validations/user-edit";
import { ROLE_LABELS_HE } from "@/types/activity-log";
import type { UserRole } from "@/types/database";
import { UnsavedBar } from "./UnsavedBar";

const ROLES: readonly UserRole[] = ["trainee", "trainer", "admin"];

/** What a switched-off account loses: staff the way in (`isAccountBlocked()`), a trainee only what reads `is_active`. */
const offMeans = (role: UserRole) =>
  role === "trainee" ? "כבוי: לא מזמין אימונים ולא מקבל סקרים ודוח שבועי" : "כבוי: לא יכול להיכנס למערכת";

/** The user's role and whether the account is on, with its facts below. Admins only. */
export function UserAccountCard({
  userId,
  account,
  children,
}: {
  userId: string;
  account: UserAccountData;
  children: ReactNode;
}) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [edit, setEdit] = useState<Partial<UserAccountData>>({});
  const shown = { ...account, ...edit };
  const changed = shown.role !== account.role || shown.is_active !== account.is_active;

  const save = () =>
    startSaving(async () => {
      const result = await updateUserAccountAction(userId, shown);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("החשבון עודכן");
      router.refresh();
    });

  return (
    <PlayerCard title="תפקיד וחשבון">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="account-role">תפקיד</Label>
          <Select
            dir="rtl"
            value={shown.role}
            onValueChange={(role) => setEdit({ ...edit, role: role as UserRole })}
            disabled={saving}
          >
            <SelectTrigger id="account-role" className="w-full data-[size=default]:h-11 lg:data-[size=default]:h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((role) => (
                <SelectItem key={role} value={role}>
                  {ROLE_LABELS_HE[role]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-h-11 items-center justify-between gap-3 border-t pt-2">
          <label htmlFor="account-active" className="min-w-0">
            <span className="block text-[14.5px] font-semibold">חשבון פעיל</span>
            <span className="block text-[13px] text-muted-foreground">{offMeans(shown.role)}</span>
          </label>
          <Switch
            id="account-active"
            checked={shown.is_active}
            onCheckedChange={(is_active) => setEdit({ ...edit, is_active })}
            disabled={saving}
          />
        </div>
        {changed && <UnsavedBar saving={saving} onCancel={() => setEdit({})} />}
      </form>
      <div className="border-t border-forest/10 pt-3">{children}</div>
    </PlayerCard>
  );
}
