"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronDown, Eye, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { ONLINE_INTAKE } from "../../../../content/online-intake";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PlayerCard } from "@/features/player-page/components/PlayerCard";
import { cn } from "@/lib/utils";
import { shortDateYear } from "@/lib/utils/iso-date";
import { israelClock, israelDateStr } from "@/lib/utils/israel-time";
import { markDoctorClearanceAction, markIntakeReadAction, type StaffIntakeView } from "../lib/actions/staff-intake";
import { answerLines } from "../lib/format";
import { CLEARANCE_NOTE_MAX, intakeStatus } from "../lib/status";

/** "18.12.2026 בשעה 12:00", in Israel time on the server and in every browser. */
const moment = (at: string) => `${shortDateYear(israelDateStr(at))} בשעה ${israelClock(at)}`;

/** Read first and open: what decides whether the trainee may start. */
const HEALTH_SECTIONS: readonly string[] = ["health", "pain"];
const ALL_SECTIONS = ONLINE_INTAKE.steps.flatMap((step) => step.sections);
const SECTIONS = [
  ...ALL_SECTIONS.filter((section) => HEALTH_SECTIONS.includes(section.id)),
  ...ALL_SECTIONS.filter((section) => !HEALTH_SECTIONS.includes(section.id)),
];

/**
 * The intake on the staff trainee page, in its details tab: the doctor
 * banner with the clearance mark, who read it, and every answered part with
 * the coach appendix's note beside it. Branch scoped by its loader.
 */
export function OnlineIntakeCard({ traineeId, view }: { traineeId: string; view: StaffIntakeView }) {
  const router = useRouter();
  const { intake } = view;
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const waitingDoctor = intakeStatus(intake) === "waiting_doctor";

  const run = (act: () => Promise<{ success: true } | { error: string }>, done: string) =>
    startTransition(async () => {
      const result = await act();
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(done);
      router.refresh();
    });

  return (
    <PlayerCard
      title="שאלון קליטה"
      end={
        !intake.read_at && (
          <Button
            variant="outline"
            size="tap"
            className="lg:h-9 lg:rounded-md"
            disabled={pending}
            onClick={() => run(() => markIntakeReadAction(traineeId), "סומן כנקרא")}
          >
            <Eye aria-hidden="true" />
            קראתי
          </Button>
        )
      }
      subtitle={
        <>
          נשלח ב-{moment(intake.submitted_at)}. חתימה: {intake.player_signature}
          {intake.parent_signature && `, וההורה ${intake.parent_signature}`}.
          {intake.version !== ONLINE_INTAKE.version && " נשלח בגרסה קודמת של השאלון."}
        </>
      }
    >
      {intake.read_at && (
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CheckCircle2 className="size-4 text-done-ink" aria-hidden="true" />
          נקרא בידי {view.readByName} ב-{moment(intake.read_at)}
        </p>
      )}

      {intake.doctor_reasons.length > 0 && (
        <div
          role="note"
          className={cn(
            "space-y-3 rounded-[14px] px-4 py-3 text-sm",
            waitingDoctor ? "border border-attention-border bg-attention" : "bg-done",
          )}
        >
          <div className={cn("flex items-start gap-2.5", waitingDoctor ? "text-attention-ink" : "text-done-ink")}>
            <Stethoscope className="mt-0.5 size-[18px] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[14.5px] font-bold">
                {waitingDoctor ? "לא מתחילים לפני אישור רופא" : "אישור רופא התקבל"}
              </p>
              <p>{intake.doctor_reasons.join(", ")}</p>
            </div>
          </div>
          {!waitingDoctor ? (
            <p>
              סומן בידי {view.clearedByName} ב-{moment(intake.doctor_cleared_at!)}
              {intake.doctor_clearance_note && `: ${intake.doctor_clearance_note}`}
            </p>
          ) : !view.mayClear ? (
            <p>מנהל או מאמן אונליין יסמן כשהאישור יגיע.</p>
          ) : (
            <>
              <Textarea
                aria-label="הערה לאישור הרופא"
                placeholder="מה כתוב באישור: רופא, תאריך, הגבלות"
                maxLength={CLEARANCE_NOTE_MAX}
                rows={2}
                className="bg-white"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <Button
                size="tap"
                className="lg:h-9 lg:rounded-md"
                disabled={pending}
                onClick={() => run(() => markDoctorClearanceAction({ traineeId, note }), "האישור נרשם")}
              >
                אישור הרופא התקבל
              </Button>
            </>
          )}
        </div>
      )}

      <div className="divide-y divide-forest/10">
        {SECTIONS.map((section) => {
          const rows = section.questions
            .map((q) => ({ q, lines: answerLines(q, intake.answers[q.id]) }))
            .filter((row) => row.lines.length > 0);
          if (rows.length === 0) return null;
          return (
            <details key={section.id} className="group" open={HEALTH_SECTIONS.includes(section.id)}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-[14.5px] font-semibold [&::-webkit-details-marker]:hidden">
                {section.title}
                <ChevronDown
                  className="size-[17px] shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="space-y-2.5 pb-3.5 text-sm">
                {section.coachHint && <p className="rounded-lg bg-chip p-2.5 text-[13px]">{section.coachHint}</p>}
                <dl className="space-y-2.5">
                  {rows.map(({ q, lines }) => (
                    <div key={q.id}>
                      <dt className="text-[13px] text-muted-foreground">{q.label}</dt>
                      {lines.map((line, i) => (
                        <dd key={`${q.id}-${i}`} className="whitespace-pre-wrap text-[14.5px]">
                          {line}
                        </dd>
                      ))}
                    </div>
                  ))}
                </dl>
              </div>
            </details>
          );
        })}
      </div>
    </PlayerCard>
  );
}
