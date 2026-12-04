"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StaffTask, TaskTone } from "../lib/types";
import { TaskIcon } from "./TaskIcon";

const DUE_STYLE: Record<TaskTone, string> = {
  late: "bg-red-50 text-red-700 font-semibold dark:bg-red-950/50 dark:text-red-300",
  today: "bg-amber-50 text-amber-800 font-semibold dark:bg-amber-950/50 dark:text-amber-300",
  soon: "bg-muted text-muted-foreground",
  later: "bg-muted text-muted-foreground",
};

/** One task: what to do, by when, why, and the one button that does it. A list opens under it. */
export function TaskRow({ task, primary }: { task: StaffTask; primary: boolean }) {
  const [open, setOpen] = useState(false);
  const listId = `task-items-${task.id}`;
  return (
    <li className="flex items-start gap-3.5 bg-card px-4 py-4 sm:px-[18px]">
      <TaskIcon name={task.icon} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15.5px] font-semibold leading-snug">{task.title}</span>
          {task.dueLabel && (
            <span className={cn("rounded-md px-2 py-px text-[12.5px]", DUE_STYLE[task.tone])}>{task.dueLabel}</span>
          )}
        </div>
        {task.detail && <p className="text-sm leading-relaxed text-muted-foreground">{task.detail}</p>}
        {task.items.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={listId}
            className="self-start py-0.5 text-[13.5px] font-semibold text-primary hover:underline"
          >
            {open ? "הסתר" : `הצג את ה-${task.items.length}`}
          </button>
        )}
        {task.items.length > 0 && (
          <ul id={listId} hidden={!open} className="mt-1.5 flex flex-col gap-px overflow-hidden rounded-lg bg-border">
            {task.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2.5 bg-muted/60 px-3 py-2.5 text-sm"
              >
                <span className="min-w-0">
                  <span className="font-semibold">{item.label}</span>
                  {item.detail && <span className="text-muted-foreground"> {item.detail}</span>}
                </span>
                <Link href={item.href} className="text-[13.5px] font-semibold text-primary hover:underline">
                  {item.actionLabel}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button asChild variant={primary ? "default" : "outline"} className="h-10 flex-none px-4 font-semibold">
        <Link href={task.href}>{task.actionLabel}</Link>
      </Button>
    </li>
  );
}
