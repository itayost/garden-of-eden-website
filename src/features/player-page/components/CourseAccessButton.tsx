"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DateInput } from "@/components/ui/date-input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { setCourseAccessMark } from "@/lib/actions/admin-course-access-mark";
import { MAX_MARK_DAYS } from "@/lib/course-access/mark";
import { addDays, shortDateIn } from "@/lib/utils/iso-date";
import { SaveCancel } from "./EntryEditor";

interface CourseAccessButtonProps {
  userId: string;
  /** The day set before, while it has not passed. */
  until: string | null;
  /** Israel day, from the server. */
  today: string;
}

/** "שינוי" of the courses: open them until a day, whoever does not train now. */
export function CourseAccessButton({ userId, until, today }: CourseAccessButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(until ?? "");
  const [saving, startSaving] = useTransition();

  const apply = (next: string | null) =>
    startSaving(async () => {
      const result = await setCourseAccessMark(userId, next);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(next ? "התאריך נשמר" : "התאריך הוסר");
      setOpen(false);
      router.refresh();
    });

  return (
    <>
      <Button
        variant="outline"
        size="tap"
        className="shrink-0 lg:h-9 lg:rounded-md"
        aria-label="שינוי הגישה לקורסים"
        onClick={() => {
          setDay(until ?? "");
          setOpen(true);
        }}
      >
        שינוי
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>קורסים פתוחים עד תאריך</DialogTitle>
            <DialogDescription>למי שלא מתאמן עכשיו ורוצים להשאיר לו את הקורסים. עד שנה קדימה.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="courses-until">עד תאריך</Label>
            <DateInput
              id="courses-until"
              value={day}
              min={today}
              max={addDays(today, MAX_MARK_DAYS)}
              onChange={(e) => setDay(e.target.value)}
              disabled={saving}
            />
          </div>
          {until !== null && (
            <Button
              variant="outline"
              size="tap"
              className="w-fit lg:h-9 lg:rounded-md"
              onClick={() => apply(null)}
              disabled={saving}
            >
              הסרת התאריך ({shortDateIn(until, today)})
            </Button>
          )}
          <SaveCancel pending={saving} canSave={day !== "" && day !== until} onSave={() => apply(day)} onCancel={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    </>
  );
}
