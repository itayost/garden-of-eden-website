"use client";

import type { Control } from "react-hook-form";
import type { EnrollmentInput } from "@/lib/validations/enrollment";
import type { RenewalLocks } from "@/lib/plans/bound-renewal";
import { CardTitle, JoinCard } from "../ui/JoinCard";
import { EmergencyCard } from "./EmergencyCard";
import { FieldGrid, JoinField, JoinGender, JoinTextArea } from "./JoinField";

interface EnrollmentDetailsProps {
  control: Control<EnrollmentInput>;
  /** Renewal: child fields taken from the account, shown read-only. */
  locks?: RenewalLocks;
  /** ISO day in Israel. */
  today: string;
  disabled: boolean;
}

/** A renewal never assigns a login phone; staff connect a missing one. */
function loginPhoneNote(locks: RenewalLocks | undefined): string {
  if (locks?.loginPhone) return "מהחשבון הקיים של החניך. לשינוי דברו איתנו בוואטסאפ.";
  if (locks) return "לחשבון הקיים עוד אין מספר להתחברות. נחבר את המספר הזה לאחר בדיקה ונעדכן בוואטסאפ.";
  return "קוד ההתחברות נשלח למספר הזה בוואטסאפ";
}

/** The details screen of /join: the child, the parent, the emergency contact. */
export function EnrollmentDetails({ control, locks, today, disabled }: EnrollmentDetailsProps) {
  return (
    <>
      <JoinCard>
        <CardTitle>פרטי החניך/ה</CardTitle>
        <FieldGrid>
          <JoinField
            control={control}
            name="childName"
            label="שם מלא"
            required
            autoComplete="section-child name"
            locked={locks?.childName}
            disabled={disabled}
          />
          <JoinField
            control={control}
            name="childBirthdate"
            label="תאריך לידה"
            required
            type="date"
            max={today}
            autoComplete="section-child bday"
            locked={locks?.childBirthdate}
            disabled={disabled}
          />
          <JoinGender control={control} name="childGender" label="בן או בת" idPrefix="child-gender" disabled={disabled} />
          <JoinField
            control={control}
            name="loginPhone"
            label="טלפון וואטסאפ של החניך (להתחברות לאפליקציה)"
            required
            ltr
            type="tel"
            inputMode="tel"
            autoComplete="section-child tel"
            placeholder="0521234567"
            note={loginPhoneNote(locks)}
            locked={locks?.loginPhone}
            disabled={disabled}
          />
          <JoinTextArea
            control={control}
            name="medicalNotes"
            label="אלרגיות / מגבלות רפואיות ידועות (אם קיימות)"
            className="sm:col-span-2"
            disabled={disabled}
          />
        </FieldGrid>
      </JoinCard>

      <JoinCard>
        <CardTitle>פרטי ההורה / האפוטרופוס</CardTitle>
        <FieldGrid>
          <JoinField
            control={control}
            name="parentName"
            label="שם מלא"
            required
            autoComplete="section-parent name"
            disabled={disabled}
          />
          <JoinField
            control={control}
            name="parentIdNumber"
            label="מספר ת.ז"
            required
            ltr
            inputMode="numeric"
            autoComplete="off"
            disabled={disabled}
          />
          <JoinField
            control={control}
            name="payerPhone"
            label="טלפון נייד (לתשלום ולקבלה)"
            required
            ltr
            type="tel"
            inputMode="tel"
            autoComplete="section-parent tel"
            placeholder="0501234567"
            disabled={disabled}
          />
          <JoinField
            control={control}
            name="email"
            label={'דוא"ל (לקבלת החשבונית)'}
            ltr
            type="email"
            autoComplete="section-parent email"
            disabled={disabled}
          />
        </FieldGrid>
      </JoinCard>

      <EmergencyCard control={control} disabled={disabled} />
    </>
  );
}
