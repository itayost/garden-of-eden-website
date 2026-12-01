"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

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
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1" role="radiogroup" aria-label="איך משלמים באשראי">
        {CHOICES.map((choice) => {
          const selected = entry === choice.value;
          return (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onEntryChange(choice.value)}
              className={cn(
                "h-11 rounded-lg text-sm font-medium transition-colors",
                selected ? "bg-background shadow-sm ring-1 ring-border" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {choice.label}
            </button>
          );
        })}
      </div>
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
