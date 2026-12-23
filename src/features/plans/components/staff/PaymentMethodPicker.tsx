"use client";

import { Banknote, CreditCard, Dumbbell, Gift, Landmark, ScrollText, Smartphone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { CHEQUE_LIMITS, type ChequeBankDraft } from "@/lib/plans/cheque";
import type { ManualPaymentMethod } from "@/lib/validations/plans-admin";
import { PAYMENT_METHOD_LABELS_HE } from "@/types/plans";

/** What a staff sheet may offer: the hand-taken methods, a Payment link (card), and a plan paid in Arbox. */
export type PickerMethod = ManualPaymentMethod | "card" | "arbox";


const ICONS: Record<PickerMethod, typeof Banknote> = {
  cash: Banknote,
  transfer: Landmark,
  bit: Smartphone,
  check: ScrollText,
  card: CreditCard,
  arbox: Dumbbell,
  free: Gift,
};

/** The hand-taken methods every staff sheet offers. */
const MANUAL_METHODS: readonly ManualPaymentMethod[] = ["cash", "transfer", "bit", "check", "free"];

export const EMPTY_CHEQUE: ChequeBankDraft = { bank: "", branch: "", account: "" };

/** The hand-taken methods, and a Payment link once online card payments are open. */
export const handMethods = (cardLinksOpen: boolean): (ManualPaymentMethod | "card")[] =>
  cardLinksOpen ? [...MANUAL_METHODS, "card"] : [...MANUAL_METHODS];

/** Methods with a reference to type; cash and a card the parent pays from the link have none. */
const REFERENCE_COPY: Partial<Record<PickerMethod, { label: string; placeholder: string }>> = {
  transfer: { label: "אסמכתא (לא חובה)", placeholder: "4 ספרות אחרונות של האסמכתא" },
  bit: { label: "אסמכתא (לא חובה)", placeholder: "4 ספרות אחרונות של האסמכתא" },
  check: { label: "מספר הצ׳ק", placeholder: "כפי שמודפס על הצ׳ק" },
  arbox: { label: "מספר המנוי או הקבלה ב-Arbox (לא חובה)", placeholder: "לדוגמה 18554133" },
};

interface PaymentMethodPickerProps<M extends PickerMethod> {
  method: M;
  reference: string;
  onMethodChange: (method: M) => void;
  onReferenceChange: (reference: string) => void;
  /** A cheque's bank, branch and account, shown while צ׳ק is chosen. */
  cheque: ChequeBankDraft;
  onChequeChange: (cheque: ChequeBankDraft) => void;
  /** The methods to offer, in order. Defaults to the hand-taken methods. */
  methods?: readonly M[];
  disabled?: boolean;
}

/** Two columns of buttons, the picked one outlined; the reference field appears where a reference exists. */
export function PaymentMethodPicker<M extends PickerMethod>({
  method,
  reference,
  onMethodChange,
  onReferenceChange,
  cheque,
  onChequeChange,
  methods = MANUAL_METHODS as readonly M[],
  disabled,
}: PaymentMethodPickerProps<M>) {
  const referenceCopy = REFERENCE_COPY[method];
  return (
    <div className="space-y-3">
      <div>
        <Label className="mb-2 block">אמצעי תשלום</Label>
        <div
          className="grid grid-cols-2 gap-2"
          role="radiogroup"
          aria-label="אמצעי תשלום"
        >
          {methods.map((value) => {
            const Icon: typeof Banknote = ICONS[value as PickerMethod];
            const selected = method === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => {
                  onMethodChange(value);
                  // A transfer's אסמכתא must never become a cheque number, or the reverse.
                  if (!REFERENCE_COPY[value] || (value === "check") !== (method === "check")) onReferenceChange("");
                }}
                className={cn(
                  "flex h-12 items-center gap-2.5 rounded-xl px-3.5 text-start text-sm outline-none ring-inset transition-colors focus-visible:ring-[3px] focus-visible:ring-ring",
                  selected
                    ? "bg-chip font-bold ring-2 ring-forest"
                    : "bg-background font-medium ring-1 ring-forest/15 hover:bg-chip/50",
                )}
              >
                <Icon className="size-[18px] shrink-0" aria-hidden="true" />
                {PAYMENT_METHOD_LABELS_HE[value]}
              </button>
            );
          })}
        </div>
      </div>
      {referenceCopy && (
        <div className="space-y-1">
          <Label htmlFor="payment-reference">{referenceCopy.label}</Label>
          <Input
            id="payment-reference"
            value={reference}
            onChange={(e) => onReferenceChange(e.target.value)}
            placeholder={referenceCopy.placeholder}
            inputMode="numeric"
            dir="ltr"
            className="h-12 rounded-xl text-base text-right"
            maxLength={method === "check" ? CHEQUE_LIMITS.number : 60}
            disabled={disabled}
          />
        </div>
      )}
      {method === "check" && <ChequeFields value={cheque} onChange={onChequeChange} disabled={disabled} />}
    </div>
  );
}

const CHEQUE_FIELDS: { key: keyof ChequeBankDraft; label: string; placeholder: string; numeric: boolean; maxLength: number }[] = [
  { key: "bank", label: "בנק", placeholder: "לדוגמה הפועלים", numeric: false, maxLength: CHEQUE_LIMITS.bank },
  { key: "branch", label: "סניף", placeholder: "מספר הסניף", numeric: true, maxLength: CHEQUE_LIMITS.branch },
  { key: "account", label: "חשבון", placeholder: "מספר החשבון", numeric: true, maxLength: CHEQUE_LIMITS.account },
];

/** Morning's receipt for a cheque needs all of these; every one is printed on the cheque. */
function ChequeFields({
  value,
  onChange,
  disabled,
}: {
  value: ChequeBankDraft;
  onChange: (cheque: ChequeBankDraft) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {CHEQUE_FIELDS.map((field) => (
        <div key={field.key} className={cn("space-y-1", field.key === "bank" && "col-span-3")}>
          <Label htmlFor={`cheque-${field.key}`}>{field.label}</Label>
          <Input
            id={`cheque-${field.key}`}
            value={value[field.key]}
            onChange={(e) => onChange({ ...value, [field.key]: e.target.value })}
            placeholder={field.placeholder}
            inputMode={field.numeric ? "numeric" : "text"}
            dir={field.numeric ? "ltr" : "rtl"}
            className={cn("h-12 rounded-xl text-base", field.numeric && "text-end")}
            maxLength={field.maxLength}
            disabled={disabled}
          />
        </div>
      ))}
    </div>
  );
}
