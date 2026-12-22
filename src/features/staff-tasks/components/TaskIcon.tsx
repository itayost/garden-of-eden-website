import {
  CalendarDays,
  Clock,
  CreditCard,
  Dumbbell,
  FileSignature,
  FileText,
  Link2,
  ListChecks,
  MessageCircle,
  Newspaper,
  Phone,
  RefreshCw,
  Ruler,
  Snowflake,
  Stethoscope,
  User,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { TaskIcon as TaskIconName, TaskTone } from "../lib/types";

const ICONS: Record<TaskIconName, LucideIcon> = {
  report: FileText,
  clock: Clock,
  news: Newspaper,
  checklist: ListChecks,
  phone: Phone,
  ruler: Ruler,
  lead: UserPlus,
  sign: FileSignature,
  link: Link2,
  refresh: RefreshCw,
  snow: Snowflake,
  user: User,
  calendar: CalendarDays,
  card: CreditCard,
  dumbbell: Dumbbell,
  stethoscope: Stethoscope,
  message: MessageCircle,
};

/** Late and today tint the tile, so urgency reads down the list before any chip is read. */
const TILE: Record<TaskTone, string> = {
  late: "bg-destructive/5 text-destructive",
  today: "bg-attention text-attention-ink",
  soon: "bg-chip text-forest",
  later: "bg-chip text-forest",
};

export function TaskIcon({ name, tone }: { name: TaskIconName; tone: TaskTone }) {
  const Icon = ICONS[name];
  return (
    <span className={cn("grid size-9 flex-none place-items-center rounded-lg sm:size-10", TILE[tone])} aria-hidden="true">
      <Icon className="size-[19px]" strokeWidth={1.8} />
    </span>
  );
}
