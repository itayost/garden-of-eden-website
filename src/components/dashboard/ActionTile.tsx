import Link from "next/link";
import {
  Activity,
  Brain,
  Check,
  ChevronLeft,
  ClipboardCheck,
  ClipboardList,
  Salad,
  Video,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

// Pages pass an icon name; the tile resolves it here.
const ICONS = {
  activity: Activity,
  brain: Brain,
  "clipboard-check": ClipboardCheck,
  "clipboard-list": ClipboardList,
  salad: Salad,
  video: Video,
} satisfies Record<string, LucideIcon>;

export type ActionTileIcon = keyof typeof ICONS;

interface ActionTileProps {
  href: string;
  icon: ActionTileIcon;
  title: string;
  /** One short status line: "מולא היום", "שבת מול הפועל", a count, etc. */
  subtitle?: string;
  /** Marks the action as already done today: the chip turns forest with a lime check. */
  completed?: boolean;
  /** Optional data-tour anchor passthrough for driver.js. */
  tourId?: string;
}

/**
 * The app's one action tile — replaces the two near-duplicate hand-rolled
 * grids (home Quick Actions and the forms index) that each used a different
 * random stock color per tile. Light chip with a forest icon; done turns the
 * chip forest with a lime check and adds the done badge.
 */
export function ActionTile({
  href,
  icon,
  title,
  subtitle,
  completed = false,
  tourId,
}: ActionTileProps) {
  const Icon = ICONS[icon];

  return (
    <Link
      href={href}
      data-tour={tourId}
      className="flex h-full flex-col gap-2 rounded-2xl border border-forest/10 bg-card p-4 text-forest transition-transform active:scale-[0.98]"
    >
      <div className="flex items-start justify-between">
        <span
          aria-hidden="true"
          className={cn(
            "flex size-10 items-center justify-center rounded-xl",
            completed ? "bg-forest text-brand-lime" : "bg-chip text-forest",
          )}
        >
          {completed ? <Check className="size-5" strokeWidth={3} /> : <Icon className="size-5" />}
        </span>
        {completed && (
          <span className="rounded-full bg-done px-2 py-0.5 text-xs font-bold text-done-ink">הושלם</span>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-bold leading-tight">{title}</p>
        {subtitle && <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      <span className="mt-auto flex items-center gap-0.5 text-xs font-bold text-forest">
        כניסה
        <ChevronLeft className="size-3.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
