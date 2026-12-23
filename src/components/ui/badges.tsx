"use client";

import { Badge } from "@/components/ui/badge";

/** Shown in place of a value the database left empty. */
function MissingValue() {
  return <span className="text-muted-foreground">-</span>;
}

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

/**
 * Yes/No boolean badge
 */
export function YesNoBadge({ value }: { value: boolean }) {
  if (value) {
    return (
      <Badge variant="outline" className="border-transparent bg-done text-done-ink">
        כן
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-destructive/30 bg-destructive/5 text-destructive">
      לא
    </Badge>
  );
}

/**
 * Difficulty level badge (1-10 scale)
 * High (8+) = destructive, Medium (5-7) = default, Low (<5) = secondary
 */
export function DifficultyBadge({ level }: { level: number | null }) {
  if (level === null) return <MissingValue />;
  const variant = level >= 8 ? "destructive" : level >= 5 ? "default" : "secondary";
  return <Badge variant={variant}>{level}/10</Badge>;
}

/**
 * Satisfaction level badge (1-10 scale)
 * High (8+) = the done tone, Medium (5-7) = secondary, Low (<5) = destructive
 */
export function SatisfactionBadge({ level }: { level: number | null }) {
  if (level === null) return <MissingValue />;
  const variant = level >= 8 ? "default" : level >= 5 ? "secondary" : "destructive";
  const className = level >= 8 ? "bg-done text-done-ink" : "";
  return <Badge variant={variant} className={className}>{level}/10</Badge>;
}

/**
 * Yes/No badge with "יש/אין" text (for injuries, etc.)
 */
export function HasBadge({ value }: { value: boolean | null }) {
  if (value === null) return <MissingValue />;
  return value ? (
    <Badge variant="destructive">יש</Badge>
  ) : (
    <Badge variant="secondary">אין</Badge>
  );
}
