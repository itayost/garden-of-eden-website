"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StaffTask, TaskTone } from "../lib/types";
import { TaskCalls } from "./TaskCalls";
import { TaskIcon } from "./TaskIcon";

const DUE_STYLE: Record<TaskTone, string> = {
  late: "bg-destructive/5 text-destructive font-semibold",
  today: "bg-attention text-attention-ink font-semibold",
  soon: "bg-muted text-muted-foreground",
  later: "bg-muted text-muted-foreground",
};

/**
 * One task: what to do, by when, why, and the one button that does it. A list
 * opens under it. On a phone the button sits under the text, so the title and
 * the reason keep the row's width. A call list has a call button on each line
 * instead of one of its own.
 */
export function TaskRow({ task, primary }: { task: StaffTask; primary: boolean }) {
  const [open, setOpen] = useState(false);
  const count = task.calls?.length ?? task.items.length;
  const shown = open || task.listOpen === true;
  const listId = `task-items-${task.id}`;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-3 bg-card px-4 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-3.5 sm:px-[18px]">
      <TaskIcon name={task.icon} tone={task.tone} />
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 text-[15.5px] font-semibold leading-snug [overflow-wrap:anywhere]">{task.title}</span>
          {task.dueLabel && (
            <span className={cn("rounded-md px-2 py-0.5 text-[12.5px] leading-none", DUE_STYLE[task.tone])}>
              {task.dueLabel}
            </span>
          )}
        </div>
        {task.detail && <p className="text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{task.detail}</p>}
        {count > 0 && !task.listOpen && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={listId}
            className="-my-2 inline-flex min-h-11 items-center gap-1 self-start text-[13.5px] font-semibold text-primary hover:underline"
          >
            {open ? "הסתר" : `הצג רשימה (${count})`}
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
          </button>
        )}
        {task.calls && <TaskCalls id={listId} calls={task.calls} hidden={!shown} />}
        {task.items.length > 0 && (
          <ul id={listId} hidden={!shown} className="mt-1 flex flex-col gap-px overflow-hidden rounded-lg bg-border">
            {task.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-x-2.5 bg-muted/60 py-1 ps-3 pe-1 text-sm"
              >
                <span className="min-w-0 py-1.5 [overflow-wrap:anywhere]">
                  <span className="font-semibold">{item.label}</span>
                  {item.detail && <span className="text-muted-foreground"> {item.detail}</span>}
                </span>
                <Link
                  href={item.href}
                  className="inline-flex min-h-10 items-center px-2 text-[13.5px] font-semibold text-primary hover:underline"
                >
                  {item.actionLabel}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {task.actionLabel && (
        <Button
          asChild
          variant={primary ? "brand" : "outline"}
          className="col-start-2 h-11 justify-self-start px-4 font-semibold sm:col-start-3 sm:row-start-1 sm:h-10"
        >
          <Link href={task.href}>{task.actionLabel}</Link>
        </Button>
      )}
    </li>
  );
}
