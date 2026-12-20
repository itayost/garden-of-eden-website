import Link from "next/link";
import { ArrowLeft, ClipboardList, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HomeCard, HomeCardHeading } from "@/components/dashboard/home-card";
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
    <HomeCard tone="attention">
      <HomeCardHeading
        icon={Icon}
        tone="attention"
        as="p"
        title={waiting ? "מחכים לאישור רופא" : "עוד לא מילאת את שאלון הקליטה"}
        subtitle={
          waiting
            ? "לפי מה שענית בשאלון צריך אישור מרופא לפני שמתחילים. שלח את האישור למאמן בוואטסאפ, והוא יסמן שהוא התקבל."
            : "בעזרתו נבנה לך תוכנית אימונים שמתאימה בדיוק לך"
        }
      />
      {!waiting && (
        <Button asChild variant="brand" size="tap" className="self-start">
          <Link href="/dashboard/forms/online-intake">
            למילוי השאלון
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      )}
    </HomeCard>
  );
}
