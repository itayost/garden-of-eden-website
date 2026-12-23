"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { SegmentChoice } from "./SegmentChoice";

/** How a card sale is paid: a link the parent pays, or the card an Admin types now. */
export type CardEntry = "link" | "staff";

const CHOICES: { value: CardEntry; label: string }[] = [
  { value: "link", label: "שליחת קישור להורה" },
  { value: "staff", label: "אני מקליד עכשיו" },
];

interface CardEntryFieldsProps {
  idPrefix: string;
  entry: CardEntry;
  onEntryChange: (entry: CardEntry) => void;
  consent: boolean;
  onConsentChange: (consent: boolean) => void;
  /** The amount the parent agrees to, as shown on the sheet. */
  amountLabel: string | null;
  disabled?: boolean;
}

/**
 * Inside "כרטיס אשראי", for Admins while staff card entry is open: send the
 * parent a link as before, or type the card now on Pelecard's page while the
 * parent is on the phone, which needs their spoken agreement first.
 */
export function CardEntryFields({
  idPrefix,
  entry,
  onEntryChange,
  consent,
  onConsentChange,
  amountLabel,
  disabled,
}: CardEntryFieldsProps) {
  return (
    <div className="space-y-3">
      <SegmentChoice label="איך משלמים באשראי" options={CHOICES} value={entry} onChange={onEntryChange} disabled={disabled} />
      {entry === "staff" && (
        <div className="flex items-start gap-3 rounded-xl border p-3">
          <Checkbox
            id={`${idPrefix}-consent`}
            checked={consent}
            onCheckedChange={(v) => onConsentChange(v === true)}
            disabled={disabled}
            className="mt-0.5"
          />
          <Label htmlFor={`${idPrefix}-consent`} className="block leading-snug">
            ההורה אישר בטלפון לחייב {amountLabel ?? "את הסכום"} בכרטיס שלו
            <span className="block text-xs font-normal text-muted-foreground">
              נשמר על ההזמנה עם השם שלך והשעה. אחרי החיוב ההורה מקבל בוואטסאפ אישור וקישור לחתימה על ההסכם.
            </span>
          </Label>
        </div>
      )}
    </div>
  );
}
