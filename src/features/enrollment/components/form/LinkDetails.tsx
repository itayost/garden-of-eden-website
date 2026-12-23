"use client";

import type { Control } from "react-hook-form";
import type { SignAgreementInput } from "@/lib/validations/agreement-sign";
import { CardTitle, JoinCard } from "../ui/JoinCard";
import { EmergencyCard } from "./EmergencyCard";
import { FieldGrid, JoinField, JoinGender, JoinTextArea } from "./JoinField";

/** The details screen of a link staff sent: only what staff could not know. */
export function LinkDetails({
  control,
  today,
  disabled,
}: {
  control: Control<SignAgreementInput>;
  /** ISO day in Israel. */
  today: string;
  disabled: boolean;
}) {
  return (
    <>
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
            name="parentEmail"
            label={'דוא"ל (לקבלת החשבונית)'}
            ltr
            type="email"
            autoComplete="section-parent email"
            className="sm:col-span-2"
            disabled={disabled}
          />
        </FieldGrid>
      </JoinCard>

      <JoinCard>
        <CardTitle>פרטי החניך/ה</CardTitle>
        <FieldGrid>
          <JoinField
            control={control}
            name="childBirthdate"
            label="תאריך לידה"
            required
            type="date"
            max={today}
            autoComplete="section-child bday"
            disabled={disabled}
          />
          <JoinGender control={control} name="childGender" label="בן או בת" idPrefix="sign-gender" disabled={disabled} />
          <JoinTextArea
            control={control}
            name="medicalNotes"
            label="אלרגיות / מגבלות רפואיות ידועות (אם קיימות)"
            className="sm:col-span-2"
            disabled={disabled}
          />
        </FieldGrid>
      </JoinCard>

      <EmergencyCard control={control} disabled={disabled} />
    </>
  );
}
