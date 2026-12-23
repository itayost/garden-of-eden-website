import { CircleAlert } from "lucide-react";

/** How many of the problems are named; the rest are counted, so the bar stays low. */
const SHOWN = 2;

/** What still stands between the draft and publishing, as it is now, by the rules the server applies. */
export function PublishNote({ problems, published }: { problems: readonly string[]; published: boolean }) {
  if (problems.length === 0) {
    return published ? null : <p className="text-sm text-muted-foreground">מוכן לפרסום</p>;
  }
  const more = problems.length - SHOWN;
  return (
    <div className="flex items-start gap-1.5 text-sm leading-relaxed text-attention-ink">
      <CircleAlert aria-hidden="true" className="mt-1 size-3.5 shrink-0" />
      <p>
        <strong className="font-semibold">{published ? "לפני שמירה:" : "לפני פרסום:"}</strong>{" "}
        {problems.slice(0, SHOWN).join(" · ")}
        {more > 0 && <span className="whitespace-nowrap font-semibold"> ועוד {more}</span>}
      </p>
    </div>
  );
}
