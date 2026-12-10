"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardList, Eye, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { ONLINE_INTAKE } from "../../../../content/online-intake";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/lib/utils/date";
import { markDoctorClearanceAction, markIntakeReadAction, type StaffIntakeView } from "../lib/actions/staff-intake";
import { answerLines } from "../lib/format";
import { CLEARANCE_NOTE_MAX, intakeStatus } from "../lib/status";

/**
 * The intake on the staff trainee page, next to "בריאות וחירום": the doctor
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
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ClipboardList className="h-5 w-5" />
          שאלון קליטה
          {intake.version !== ONLINE_INTAKE.version && <Badge variant="outline">גרסה {intake.version}</Badge>}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          נשלח {formatDateTime(intake.submitted_at)} · נחתם בידי {intake.player_signature}
          {intake.parent_signature && ` ובידי ההורה ${intake.parent_signature}`}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {intake.doctor_reasons.length > 0 && (
          <div className={`rounded-xl border p-3 ${waitingDoctor ? "border-orange-500/60 bg-orange-500/10" : "border-grass/40 bg-grass/5"}`}>
            <p className="flex items-center gap-2 font-semibold">
              <Stethoscope className="h-4 w-4" />
              {waitingDoctor ? "לא מתחילים לפני אישור רופא" : "אישור רופא התקבל"}
            </p>
            <ul className="mt-1 list-disc ps-5 text-sm">
              {intake.doctor_reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
            {waitingDoctor && !view.mayClear ? (
              <p className="mt-2 text-sm text-muted-foreground">מנהל או מאמן אונליין יסמן כשהאישור יגיע.</p>
            ) : waitingDoctor ? (
              <div className="mt-3 space-y-2">
                <Textarea
                  aria-label="הערה לאישור הרופא"
                  placeholder="מה ראית באישור (רופא, תאריך, הגבלות)"
                  maxLength={CLEARANCE_NOTE_MAX}
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <Button
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    run(() => markDoctorClearanceAction({ traineeId, note }), "האישור נרשם")
                  }
                >
                  סמן: אישור רופא התקבל
                </Button>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                סומן בידי {view.clearedByName} ב-{formatDateTime(intake.doctor_cleared_at!)}
                {intake.doctor_clearance_note && `: ${intake.doctor_clearance_note}`}
              </p>
            )}
          </div>
        )}

        {intake.read_at ? (
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-grass" />
            נקרא בידי {view.readByName} ב-{formatDateTime(intake.read_at)}
          </p>
        ) : (
          <Button variant="outline" size="sm" disabled={pending} onClick={() => run(() => markIntakeReadAction(traineeId), "סומן כנקרא")}>
            <Eye className="me-1.5 h-4 w-4" />
            קראתי את השאלון
          </Button>
        )}

        <div className="space-y-2">
          {ONLINE_INTAKE.steps.flatMap((step) => step.sections).map((section) => {
            const rows = section.questions
              .map((q) => ({ q, lines: answerLines(q, intake.answers[q.id]) }))
              .filter((row) => row.lines.length > 0);
            if (rows.length === 0) return null;
            return (
              <details key={section.id} className="rounded-xl border p-3" open={section.id === "health" || section.id === "pain"}>
                <summary className="cursor-pointer font-semibold">{section.title}</summary>
                {section.coachHint && <p className="mt-2 rounded-lg bg-muted/60 p-2 text-xs text-muted-foreground">{section.coachHint}</p>}
                <dl className="mt-2 space-y-2 text-sm">
                  {rows.map(({ q, lines }) => (
                    <div key={q.id}>
                      <dt className="text-muted-foreground">{q.label}</dt>
                      {lines.map((line, i) => (
                        <dd key={`${q.id}-${i}`} className="whitespace-pre-wrap">
                          {line}
                        </dd>
                      ))}
                    </div>
                  ))}
                </dl>
              </details>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
