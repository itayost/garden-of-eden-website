import Link from "next/link";
import { ArrowLeft, ClipboardList, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { IntakeStatus } from "../lib/status";

/**
 * The dashboard's reminder for an online trainee: fill the intake, or, once
 * sent with a health answer that needs it, bring a doctor's clearance. Shows
 * nothing once the intake is ready.
 */
export function IntakePromptCard({ status }: { status: IntakeStatus }) {
  if (status === "ready") return null;
  const waiting = status === "waiting_doctor";
  const Icon = waiting ? Stethoscope : ClipboardList;
  return (
    <Card className="border-orange-500/50 bg-orange-500/5">
      <CardContent className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-4">
          <div className="shrink-0 rounded-full bg-orange-500 p-2">
            <Icon className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="font-semibold">{waiting ? "מחכים לאישור רופא" : "עוד לא מילאת את שאלון הקליטה"}</p>
            <p className="text-sm text-muted-foreground">
              {waiting
                ? "לפי מה שענית בשאלון צריך אישור מרופא לפני שמתחילים. שלח את האישור למאמן בוואטסאפ, והוא יסמן שהוא התקבל."
                : "בעזרתו נבנה לך תוכנית אימונים שמתאימה בדיוק לך"}
            </p>
          </div>
        </div>
        {!waiting && (
          <Button asChild className="shrink-0 self-start sm:self-auto">
            <Link href="/dashboard/forms/online-intake">
              למילוי השאלון
              <ArrowLeft className="ms-2 h-4 w-4" />
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
