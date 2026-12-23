"use client";

import { Badge } from "@/components/ui/badge";

/**
 * Role badge component
 * A role is not a state, so no tone: admin forest, trainer outlined, trainee chip.
 * A missing role reads as trainee, the column default.
 */
export function RoleBadge({ role }: { role: string | null }) {
  switch (role) {
    case "admin":
      return <Badge>מנהל</Badge>;
    case "trainer":
      return <Badge variant="outline" className="border-forest/25 text-forest">מאמן</Badge>;
    default:
      return <Badge variant="secondary">מתאמן</Badge>;
  }
}

/**
 * Active/Inactive status badge
 * Active = the done tone, Inactive = the danger tone
 */
export function StatusBadge({ isActive }: { isActive: boolean }) {
  if (isActive) {
    return (
      <Badge variant="outline" className="border-transparent bg-done text-done-ink">
        פעיל
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-destructive/30 bg-destructive/5 text-destructive">
      לא פעיל
    </Badge>
  );
}
