import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The trainee area's one card language: a white card on the paper ground,
 * an icon chip, a title and one line under it. Tone follows the card's
 * state, never its subject: attention for something the trainee must fill,
 * danger for something that ended.
 */
export type HomeCardTone = "default" | "attention" | "danger" | "done";

const CARD_TONE: Record<HomeCardTone, string> = {
  default: "border-forest/10 bg-card",
  attention: "border-attention-border bg-attention",
  danger: "border-destructive/40 bg-destructive/5",
  done: "border-done-ink/15 bg-done",
};

const CHIP_TONE: Record<HomeCardTone, string> = {
  default: "bg-chip text-forest",
  attention: "bg-attention-chip text-attention-ink",
  danger: "bg-destructive/10 text-destructive",
  done: "bg-done text-done-ink",
};

export function HomeCard({
  tone = "default",
  className,
  children,
  ...rest
}: { tone?: HomeCardTone; className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col gap-3 rounded-2xl border p-4 text-forest", CARD_TONE[tone], className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardIcon({
  icon: Icon,
  tone = "default",
  className,
}: {
  icon: LucideIcon;
  tone?: HomeCardTone;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", CHIP_TONE[tone], className)}
    >
      <Icon className="size-5" />
    </span>
  );
}

/** Icon chip, title and one line under it; `end` sits at the far side (a badge or a button). */
export function HomeCardHeading({
  icon,
  title,
  subtitle,
  tone = "default",
  end,
  as: Title = "h2",
}: {
  icon: LucideIcon;
  title: ReactNode;
  subtitle?: ReactNode;
  tone?: HomeCardTone;
  end?: ReactNode;
  as?: "h2" | "h3" | "p";
}) {
  return (
    <div className="flex items-center gap-3">
      <CardIcon icon={icon} tone={tone} />
      <div className="min-w-0 flex-1">
        <Title className="text-base font-bold leading-snug">{title}</Title>
        {subtitle && <p className="text-sm leading-snug text-muted-foreground">{subtitle}</p>}
      </div>
      {end}
    </div>
  );
}

/** A trainee page's title and the one line under it, as on the home page. */
export function PageHeader({
  title,
  subtitle,
  end,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  end?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex items-start gap-3 pb-1", className)}>
      <div className="min-w-0 flex-1">
        <h1 className="text-[28px] font-extrabold leading-tight text-forest">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {end}
    </header>
  );
}

/**
 * Radix Tabs drawn like the place tabs (HubTabs): a white row with a hairline,
 * the open tab forest with lime text. Pass to TabsList and TabsTrigger.
 */
export const SEGMENT_LIST_CLASS = "h-auto w-full gap-1 rounded-xl border border-forest/10 bg-card p-1";
export const SEGMENT_TRIGGER_CLASS =
  "h-10 flex-1 rounded-lg font-bold text-muted-foreground data-[state=active]:bg-forest data-[state=active]:text-brand-lime data-[state=active]:shadow-none";

/** The small label above a group of cards ("פעולות מהירות"). */
export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="pt-4 text-[13px] font-bold text-muted-foreground">{children}</h2>;
}
