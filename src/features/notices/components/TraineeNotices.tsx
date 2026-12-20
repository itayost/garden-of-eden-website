"use client";

import { useState, useTransition } from "react";
import { BellRing, X } from "lucide-react";
import { toast } from "sonner";
import { CardIcon, HomeCard } from "@/components/dashboard/home-card";
import { dismissNoticeAction, type TraineeNotice } from "../lib/notices";

/** What changed for the Trainee without them doing it, until they close it. */
export function TraineeNotices({ notices }: { notices: TraineeNotice[] }) {
  const [open, setOpen] = useState(notices);
  const [pending, startTransition] = useTransition();
  if (open.length === 0) return null;

  const dismiss = (id: string) =>
    startTransition(async () => {
      const result = await dismissNoticeAction(id);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setOpen((current) => current.filter((n) => n.id !== id));
    });

  return (
    <section aria-label="עדכונים" className="space-y-3">
      {open.map((notice) => (
        <HomeCard key={notice.id} role="status" tone="attention" className="flex-row items-start">
          <CardIcon icon={BellRing} tone="attention" />
          <p className="flex-1 self-center text-sm leading-relaxed">{notice.body}</p>
          <button
            type="button"
            onClick={() => dismiss(notice.id)}
            disabled={pending}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl text-attention-ink hover:bg-attention-chip"
            aria-label="סגירת ההודעה"
          >
            <X className="size-4" />
          </button>
        </HomeCard>
      ))}
    </section>
  );
}
