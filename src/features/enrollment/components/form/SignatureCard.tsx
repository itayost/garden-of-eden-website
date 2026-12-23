"use client";

import type { Control, FieldValues, Path } from "react-hook-form";
import { SIGNATURE_STATEMENT } from "../../lib/declarations";
import { CardTitle, JoinCard } from "../ui/JoinCard";
import { JoinField } from "./JoinField";

interface SignatureCardProps<T extends FieldValues> {
  control: Control<T>;
  disabled: boolean;
  /** The parent's name as typed on the details screen, when the signature must repeat it. */
  typedName?: string;
}

export function SignatureCard<T extends FieldValues & { signatureName: string }>({
  control,
  disabled,
  typedName,
}: SignatureCardProps<T>) {
  return (
    <JoinCard className="gap-3.5">
      <CardTitle>חתימה</CardTitle>
      <p className="text-pretty">{SIGNATURE_STATEMENT}</p>
      <div className="space-y-1.5">
        <JoinField
          control={control}
          name={"signatureName" as Path<T>}
          label="שם ההורה כחתימה"
          required
          autoComplete="section-parent name"
          placeholder="הקלידו את שמכם המלא"
          disabled={disabled}
        />
        {typedName && (
          <p className="text-[13.5px] text-muted-foreground">
            השם כפי שהוקלד בפרטי ההורה: <strong className="font-bold text-forest">{typedName}</strong>
          </p>
        )}
        <p className="text-[13px] text-muted-foreground">הקלדת השם מהווה חתימה דיגיטלית על ההסכם</p>
      </div>
    </JoinCard>
  );
}
