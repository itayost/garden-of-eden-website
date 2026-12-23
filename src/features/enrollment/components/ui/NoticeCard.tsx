import type { ReactNode } from "react";
import { CircleAlert, Info, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { JoinCard } from "./JoinCard";

export type NoticeTone = "plain" | "done" | "attention" | "danger";

const TONES: Record<NoticeTone, string> = {
  plain: "bg-chip text-forest",
  done: "bg-done text-done-ink",
  attention: "bg-attention-chip text-attention-ink",
  danger: "bg-destructive/10 text-destructive",
};

interface NoticeCardProps {
  icon: LucideIcon;
  tone?: NoticeTone;
  title: string;
  children?: ReactNode;
  /** What to press next. */
  action?: ReactNode;
  spin?: boolean;
  as?: "h1" | "h2";
}

/** A screen that says one thing: what happened and what to do now. */
export function NoticeCard({ icon: Icon, tone = "plain", title, children, action, spin, as: Title = "h2" }: NoticeCardProps) {
  return (
    <JoinCard className="p-5">
      <span aria-hidden className={cn("flex size-12 items-center justify-center rounded-[14px]", TONES[tone])}>
        <Icon className={cn("size-6", spin && "animate-spin motion-reduce:animate-none")} />
      </span>
      <div className="space-y-1.5">
        <Title className="text-xl font-bold leading-snug">{title}</Title>
        {children && <div className="text-pretty text-[15px] text-muted-foreground">{children}</div>}
      </div>
      {action}
    </JoinCard>
  );
}

/** A refusal said above the thing it is about: a declined card. */
export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2.5 rounded-xl bg-destructive/10 px-3.5 py-3 text-[14.5px] font-semibold text-destructive">
      <CircleAlert className="mt-0.5 size-[19px] shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** One line of information in a card of its own, with an optional way out. */
export function InfoCard({ icon: Icon = Info, children, action }: { icon?: LucideIcon; children: ReactNode; action?: ReactNode }) {
  return (
    <JoinCard className="gap-3.5">
      <div className="flex items-start gap-3 text-[15px]">
        <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
        <p className="min-w-0">{children}</p>
      </div>
      {action}
    </JoinCard>
  );
}
