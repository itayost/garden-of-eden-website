"use client";

import type { Control, FieldValues, Path } from "react-hook-form";
import { CardTitle, JoinCard } from "../ui/JoinCard";
import { FieldGrid, JoinField } from "./JoinField";

interface EmergencyValues extends FieldValues {
  emergencyContactName: string;
  emergencyContactPhone: string;
}

/** The second contact both agreement forms ask for. */
export function EmergencyCard<T extends EmergencyValues>({ control, disabled }: { control: Control<T>; disabled: boolean }) {
  return (
    <JoinCard>
      <CardTitle>איש קשר נוסף למקרה חירום</CardTitle>
      <FieldGrid>
        <JoinField
          control={control}
          name={"emergencyContactName" as Path<T>}
          label="שם מלא"
          required
          autoComplete="section-emergency name"
          disabled={disabled}
        />
        <JoinField
          control={control}
          name={"emergencyContactPhone" as Path<T>}
          label="טלפון"
          required
          ltr
          type="tel"
          inputMode="tel"
          autoComplete="section-emergency tel"
          disabled={disabled}
        />
      </FieldGrid>
    </JoinCard>
  );
}
