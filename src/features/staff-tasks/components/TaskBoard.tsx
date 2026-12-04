import type { BoardSection } from "../lib/arrange";
import { TaskRow } from "./TaskRow";

/** The sections of the board, each a list of tasks; the first task of a section gets the filled button. */
export function TaskBoard({ sections }: { sections: readonly BoardSection[] }) {
  if (sections.length === 0) {
    return (
      <div className="rounded-xl border bg-card px-5 py-8 text-center">
        <p className="text-base font-semibold">אין משימות פתוחות</p>
        <p className="mt-1 text-sm text-muted-foreground">כשמשהו יחכה לך, הוא יופיע כאן.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {sections.map((section) => (
        <section key={section.key} aria-labelledby={`board-${section.key}`} className="flex flex-col gap-2.5">
          <h2 id={`board-${section.key}`} className="flex items-center gap-2 text-[15px] font-bold">
            {section.title}
            <span className="text-[13px] font-medium text-muted-foreground">{section.tasks.length}</span>
          </h2>
          <ul className="flex flex-col gap-px overflow-hidden rounded-xl border bg-border">
            {section.tasks.map((task, i) => (
              <TaskRow key={task.id} task={task} primary={i === 0 && section.key !== "later"} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
