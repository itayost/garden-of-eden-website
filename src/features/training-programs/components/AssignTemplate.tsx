"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { openProgramAction } from "@/features/training-programs/lib/actions/programs";
import type { OnlineTrainee, ProgramTemplateSummary } from "@/features/training-programs/lib/types";
import { firstNameOf } from "@/lib/utils/profile";
import { isValidDateString } from "@/lib/validations/common";
import { perWeekText } from "@/lib/workouts/program-draft";
import { openedText } from "./NewProgramDialog";
import { DaysField, StartField } from "./program-fields";

interface AssignTemplateProps {
  template: ProgramTemplateSummary;
  trainees: readonly OnlineTrainee[];
  startsOn: string;
}

/** Opens a template at one player: who, from when and on which days. */
export function AssignTemplate({ template, trainees, startsOn: offered }: AssignTemplateProps) {
  const router = useRouter();
  const [traineeId, setTraineeId] = useState("");
  const [startsOn, setStartsOn] = useState(offered);
  const [days, setDays] = useState<number[]>([]);
  const [pending, startTransition] = useTransition();
  const trainee = trainees.find((one) => one.id === traineeId);
  const ready = trainee && isValidDateString(startsOn) && days.length === template.daysPerWeek;

  const open = () => {
    if (!ready) return;
    startTransition(async () => {
      const result = await openProgramAction({
        traineeId,
        name: template.name,
        goal: template.goal,
        startsOn,
        weeks: template.weeks,
        trainingDays: days,
        startsFrom: "blank",
        templateId: template.id,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(openedText(result.data));
      router.push(`/admin/schedule/session/${traineeId}?date=${result.data.startsOn}`);
    });
  };

  if (trainees.length === 0) {
    return <p className="rounded-xl bg-chip px-3.5 py-3 text-sm">אין עדיין שחקני אונליין פעילים לשייך אליהם את התבנית.</p>;
  }
  return (
    <fieldset disabled={pending} className="min-w-0 space-y-3.5 rounded-2xl bg-chip p-3.5">
      <legend className="sr-only">שיוך לשחקן</legend>
      <h3 aria-hidden="true" className="font-bold">
        שיוך לשחקן
      </h3>
      <div className="space-y-1.5">
        <Label htmlFor="assign-trainee">שחקן</Label>
        <Select dir="rtl" value={traineeId} onValueChange={setTraineeId}>
          <SelectTrigger id="assign-trainee" className="w-full rounded-xl bg-card data-[size=default]:h-11">
            <SelectValue placeholder="בחירת שחקן" />
          </SelectTrigger>
          <SelectContent>
            {trainees.map((one) => (
              <SelectItem key={one.id} value={one.id}>
                {one.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <StartField value={startsOn} onChange={setStartsOn} />
      <DaysField
        value={days}
        onChange={setDays}
        hint={days.length === template.daysPerWeek ? null : `בתבנית ${perWeekText(template.daysPerWeek)}, נבחרו ${days.length}`}
      />
      <Button type="button" size="tap" className="w-full font-bold" disabled={!ready || pending} onClick={open}>
        {pending && <Loader2 className="animate-spin" />}
        {trainee ? `פתיחה אצל ${firstNameOf(trainee.name)}` : "פתיחה אצל השחקן"}
      </Button>
    </fieldset>
  );
}
