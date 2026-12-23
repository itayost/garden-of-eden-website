import type { BoardSection } from "../lib/arrange";
import { TaskRow } from "./TaskRow";

/**
 * The sections of the board, each a list of tasks. Only the most pressing
 * task on the board, and only when it is late or due today, gets the filled
 * button; the rest are outlined, so the eye lands on one thing.
 */
export function TaskBoard({ sections, someFailed }: { sections: readonly BoardSection[]; someFailed: boolean }) {
  if (sections.length === 0) {
    // With a source that failed, "nothing open" may not be true; the failure note says so above.
    if (someFailed) return null;
    return (
      <div className="rounded-2xl border border-forest/10 bg-card px-5 py-8 text-center">
        <p className="text-base font-semibold">אין משימות פתוחות</p>
        <p className="mt-1 text-sm text-muted-foreground">כשמשהו יחכה לך, הוא יופיע כאן.</p>
      </div>
    );
  }
  const first = sections[0].tasks[0];
  const primaryId = first && (first.tone === "late" || first.tone === "today") ? first.id : null;
  return (
    <div className="flex flex-col gap-6">
      {sections.map((section) => (
        <section key={section.key} aria-labelledby={`board-${section.key}`} className="flex flex-col gap-2.5">
          <h2 id={`board-${section.key}`} className="flex items-center gap-2 text-[15px] font-bold">
            {section.title}
            <span className="rounded-full bg-chip px-2 text-[12.5px] font-medium leading-5 text-muted-foreground">
              {section.tasks.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-px overflow-hidden rounded-2xl border border-forest/10 bg-border">
            {section.tasks.map((task) => (
              <TaskRow key={task.id} task={task} primary={task.id === primaryId} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
