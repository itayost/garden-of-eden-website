"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { APP_ACCESS_LABELS } from "@/lib/access/access-status";
import type { AccessOverride } from "@/lib/access/course-access";
import { setAccessOverride } from "@/lib/actions/admin-access-override";
import { cn } from "@/lib/utils";
import { SaveCancel } from "./EntryEditor";

interface AppAccessButtonProps {
  userId: string;
  current: AccessOverride;
  /** What Arbox alone would open, and why. */
  byArbox: { state: string; reason: string };
}

/** "שינוי" of what is open in the app: by Arbox, everything, or the digital course alone. */
export function AppAccessButton({ userId, current, byArbox }: AppAccessButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<AccessOverride>(current);
  const [saving, startSaving] = useTransition();

  const options: readonly { value: AccessOverride; title: string; hint: string }[] = [
    { value: null, title: "לפי Arbox", hint: `כרגע: ${byArbox.state}. ${byArbox.reason}.` },
    { value: "full", title: APP_ACCESS_LABELS.full, hint: "גם אם ב-Arbox לא רשום תשלום על אימונים" },
    { value: "course_only", title: APP_ACCESS_LABELS.course_only, hint: "בלי אימונים, תזונה ומבדקים" },
  ];

  const save = () =>
    startSaving(async () => {
      const result = await setAccessOverride(userId, picked);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success("הגישה לאפליקציה עודכנה");
      setOpen(false);
      router.refresh();
    });

  return (
    <>
      <Button
        variant="outline"
        size="tap"
        className="shrink-0 lg:h-9 lg:rounded-md"
        aria-label="שינוי הגישה לאפליקציה"
        onClick={() => {
          setPicked(current);
          setOpen(true);
        }}
      >
        שינוי
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>מה פתוח לו באפליקציה</DialogTitle>
          </DialogHeader>
          <fieldset className="space-y-2" disabled={saving}>
            <legend className="sr-only">מה פתוח לו באפליקציה</legend>
            {options.map((option) => (
              <label
                key={option.title}
                className={cn(
                  "block cursor-pointer rounded-xl px-3.5 py-2.5 ring-inset has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                  option.value === picked ? "ring-2 ring-forest" : "ring-1 ring-forest/15 hover:bg-chip/50",
                )}
              >
                <input
                  type="radio"
                  name="app-access"
                  className="sr-only"
                  checked={option.value === picked}
                  onChange={() => setPicked(option.value)}
                />
                <span className="block text-[14.5px] font-bold">{option.title}</span>
                <span className="block text-[13px] text-muted-foreground">{option.hint}</span>
              </label>
            ))}
          </fieldset>
          <SaveCancel pending={saving} canSave={picked !== current} onSave={save} onCancel={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
