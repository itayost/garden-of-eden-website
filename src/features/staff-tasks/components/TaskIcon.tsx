import {
  CalendarDays,
  Clock,
  CreditCard,
  Dumbbell,
  FileSignature,
  FileText,
  Link2,
  ListChecks,
  Newspaper,
  PenLine,
  Phone,
  RefreshCw,
  Ruler,
  Snowflake,
  User,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import type { TaskIcon as TaskIconName } from "../lib/types";

const ICONS: Record<TaskIconName, LucideIcon> = {
  report: FileText,
  clock: Clock,
  news: Newspaper,
  checklist: ListChecks,
  phone: Phone,
  pen: PenLine,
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
};

export function TaskIcon({ name }: { name: TaskIconName }) {
  const Icon = ICONS[name];
  return (
    <span className="grid size-10 flex-none place-items-center rounded-lg bg-muted text-foreground/80" aria-hidden="true">
      <Icon className="size-[19px]" strokeWidth={1.8} />
    </span>
  );
}
