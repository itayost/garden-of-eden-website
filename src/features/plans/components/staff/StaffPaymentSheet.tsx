"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SheetDialogContent } from "@/components/ui/sheet-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { shortDate } from "@/lib/utils/iso-date";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { arboxTermsFromProduct, type ArboxTermsDraft } from "@/lib/plans/arbox-terms";
import {
  getStaffPaymentContextAction,
  recordTraineePaymentAction,
  type StaffPaymentContext,
} from "../../lib/actions/staff-payment";
import { recordArboxPlanAction } from "../../lib/actions/staff-arbox-plan";
import { createPaymentLinkAction } from "../../lib/actions/payment-link";
import { PaymentLinkResult, type SheetDone } from "./PaymentLinkResult";
import { CardEntryFields, type CardEntry } from "./CardEntryFields";
import { ArboxTermsFields } from "./ArboxTermsFields";
import { DiscountFields } from "./DiscountFields";
import { FreeReasonField, freeReasonReady } from "./FreeReasonField";
import { ManualCardFields } from "./ManualCardFields";
import { readManualCard, type ManualCardDraft } from "@/lib/plans/manual-card";
import { useDiscount } from "./useDiscount";
import { EMPTY_CHEQUE, handMethods, PaymentMethodPicker, type PickerMethod } from "./PaymentMethodPicker";
import type { ChequeBankDraft } from "@/lib/plans/cheque";
import { PaymentResult } from "./PaymentResult";
import { ProductPicker } from "./ProductPicker";
import { morningNote, SaleBar } from "./SaleBar";
import { SegmentChoice } from "./SegmentChoice";
import { SheetLines, StartDateLine, WhatsAppLine } from "./SheetLines";
import { saleAmounts, saleStart, shekels } from "../../lib/sale-summary";

/**
 * What the sheet offers: the hand-taken methods, a Payment link once online
 * card payments are open, and for Admins and Branch managers an Arbox sale
 * the import missed, as a repair.
 */
const PLAN_KINDS = [
  { value: "catalog", label: "מהמחירון" },
  { value: "manual", label: "כרטיסייה ידנית" },
] as const;

const methodsFor = (cardLinksOpen: boolean, managed: boolean): PickerMethod[] => [
  ...handMethods(cardLinksOpen),
  ...(managed ? (["arbox"] as const) : []),
];

interface StaffPaymentSheetProps {
  traineeId: string;
  isAdmin: boolean;
  open: boolean;
  /** `paid` is true when the sheet closes after a recorded payment. */
  onOpenChange: (open: boolean, paid?: boolean) => void;
}

/**
 * A payment for a trainee who already has an account. Opens with the
 * current plan's product preselected and says when the new plan starts;
 * chaining after a running plan is automatic.
 */
export function StaffPaymentSheet({ traineeId, isAdmin, open, onOpenChange }: StaffPaymentSheetProps) {
  const router = useRouter();
  const [context, setContext] = useState<StaffPaymentContext | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [productId, setProductId] = useState<string | null>(null);
  const [method, setMethod] = useState<PickerMethod>("cash");
  // Only while Arbox is chosen; re-filled from the product whenever it changes.
  const [arboxTerms, setArboxTerms] = useState<ArboxTermsDraft | null>(null);
  const [reference, setReference] = useState("");
  const [cheque, setCheque] = useState<ChequeBankDraft>(EMPTY_CHEQUE);
  // Only offered when nothing is current or queued; otherwise the queue decides.
  const [startsOn, setStartsOn] = useState("");
  const [sendWhatsApp, setSendWhatsApp] = useState(true);
  // Inside "כרטיס אשראי": a link for the parent, or an Admin typing the card now.
  const [cardEntry, setCardEntry] = useState<CardEntry>("link");
  const [phoneConsent, setPhoneConsent] = useState(false);
  // A Plan given without charging: its reason (any staff member).
  const [freeReason, setFreeReason] = useState("");
  const [duplicate, setDuplicate] = useState<number | null>(null);
  // What the sheet shows when done: a recorded payment, or a Payment link.
  const [done, setDone] = useState<SheetDone | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getStaffPaymentContextAction(traineeId).then((ctx) => {
      if (cancelled) return;
      if ("error" in ctx) {
        setLoadError(ctx.error);
        return;
      }
      setContext(ctx);
      setStartsOn(ctx.today);
      setProductId(ctx.currentProductId && ctx.products.some((p) => p.id === ctx.currentProductId) ? ctx.currentProductId : (ctx.products[0]?.id ?? null));
    });
    return () => {
      cancelled = true;
    };
  }, [open, traineeId]);

  const selectedProduct = context?.products.find((p) => p.id === productId) ?? null;
  // A manual Card (Admin or the branch's manager): typed terms instead of a catalog product.
  const [manualDraft, setManualDraft] = useState<ManualCardDraft | null>(null);
  // A draft exists only while the context offers a manual Card (startManual), and resets on close.
  const manual = manualDraft ? readManualCard(manualDraft) : null;
  const saleProductId = manualDraft ? (context?.manualCard?.productId ?? null) : productId;
  const chooseKind = (kind: string) => {
    if (kind !== "manual" || !context?.manualCard) {
      setManualDraft(null);
      return;
    }
    setManualDraft(context.manualCard.draft);
    if (method === "arbox") setMethod("cash");
  };
  // A start can be chosen when nothing is current or queued, and always for an
  // Add-on, which sits outside the queue (a manual Card is a Card, never an Add-on).
  // A Payment link's Plan joins the queue when the parent pays: no start to choose.
  const canChooseStart =
    method !== "card" && context !== null && (!context.startsAfterCurrent || (!manualDraft && selectedProduct?.kind === "addon"));

  const prefillArbox = (nextProductId: string | null) => {
    const product = context?.products.find((p) => p.id === nextProductId);
    setArboxTerms(product && context ? arboxTermsFromProduct(product, context.startsOn) : null);
  };

  const chooseMethod = (next: PickerMethod) => {
    setMethod(next);
    if (next === "arbox") prefillArbox(productId);
    else setArboxTerms(null);
  };

  // Admins and the branch's manager: an Arbox repair, or a Discount.
  const isManaged = (id: string | null) => context?.products.find((p) => p.id === id)?.managed ?? false;
  const free = method === "free";
  const discount = useDiscount(selectedProduct, method !== "arbox" && !free && !manualDraft);
  const typing = method === "card" && cardEntry === "staff" && Boolean(context?.cardEntryOpen);
  const cardAmount = manual?.terms?.priceIls ?? discount.discount?.amountIls ?? selectedProduct?.price_ils ?? null;

  // The price the sheet's foot leads with, before a Discount.
  const arboxPaid = arboxTerms ? Number(arboxTerms.amountIls) || null : null;
  const listPrice =
    method === "arbox" ? arboxPaid : manualDraft ? (manual?.terms?.priceIls ?? null) : (selectedProduct?.price_ils ?? null);
  const blocked =
    !saleProductId ||
    Boolean(discount.problem) ||
    Boolean(manual?.problem) ||
    (free && !freeReasonReady(freeReason)) ||
    (typing && !phoneConsent);

  const chooseProduct = (next: string | null) => {
    setProductId(next);
    discount.reset();
    if (method !== "arbox") return;
    if (isManaged(next)) prefillArbox(next);
    else chooseMethod("cash");
  };

  const submitArbox = (confirmDuplicate: boolean) => {
    if (!productId || !arboxTerms || !selectedProduct) return;
    startTransition(async () => {
      const outcome = await recordArboxPlanAction({
        traineeId,
        productId,
        startsOn: arboxTerms.startsOn,
        endsOn: arboxTerms.endsOn,
        sessionsTotal: selectedProduct.sessions_total === null ? null : Number(arboxTerms.sessionsTotal),
        amountIls: Number(arboxTerms.amountIls),
        reference,
        confirmDuplicate,
      });
      if ("error" in outcome) {
        toast.error(outcome.error);
        return;
      }
      if ("duplicate" in outcome) {
        setDuplicate(outcome.duplicate.minutesAgo);
        return;
      }
      toast.success(`המסלול נוצר: ${shortDate(outcome.startsOn)} עד ${shortDate(outcome.endsOn)}`);
      finish(true);
    });
  };

  const submitLink = () => {
    if (!saleProductId) return;
    startTransition(async () => {
      const outcome = await createPaymentLinkAction({
        traineeId,
        productId: saleProductId,
        sendWhatsApp,
        discount: discount.discount,
        manualCard: manual?.terms ?? null,
        cardEntry: typing,
        phoneConsent: typing && phoneConsent,
      });
      if ("error" in outcome) {
        toast.error(outcome.error);
        return;
      }
      // A full load: the staff card page needs its own enforced CSP.
      if (outcome.payUrl) {
        window.location.assign(outcome.payUrl);
        return;
      }
      setDone({ kind: "link", result: outcome });
    });
  };

  const submit = (confirmDuplicate = false) => {
    if (!saleProductId) return;
    if (method === "arbox") {
      submitArbox(confirmDuplicate);
      return;
    }
    if (method === "card") {
      submitLink();
      return;
    }
    startTransition(async () => {
      const outcome = await recordTraineePaymentAction({
        traineeId,
        productId: saleProductId,
        manualCard: manual?.terms ?? null,
        paymentMethod: method,
        reference,
        cheque: method === "check" ? cheque : null,
        startsOn: canChooseStart ? startsOn : null,
        sendWhatsApp,
        discount: discount.discount,
        freeReason: free ? freeReason : null,
        confirmDuplicate,
      });
      if ("error" in outcome) {
        toast.error(outcome.error);
        return;
      }
      if ("duplicate" in outcome) {
        setDuplicate(outcome.duplicate.minutesAgo);
        return;
      }
      setDuplicate(null);
      setDone({ kind: "paid", result: outcome });
    });
  };

  // State resets on close, not in the effect: the next open reloads fresh.
  const finish = (paid: boolean) => {
    onOpenChange(false, paid);
    if (paid) router.refresh();
    setDone(null);
    setFreeReason("");
    setManualDraft(null);
    setDuplicate(null);
    setMethod("cash");
    setCardEntry("link");
    setPhoneConsent(false);
    setArboxTerms(null);
    discount.reset();
    setReference("");
    setCheque(EMPTY_CHEQUE);
    setContext(null);
    setLoadError(null);
  };
  // A Payment link sold nothing yet: the sheet closes as unpaid.
  const close = () => finish(done?.kind === "paid");

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? onOpenChange(true) : close())}>
      <SheetDialogContent>
        <DialogHeader className="px-4 pt-4 pb-3 text-start sm:px-6 sm:pt-6">
          <DialogTitle>
            {done?.kind === "paid" ? "נרשם" : done ? "קישור לתשלום" : (context?.traineeName ?? "רישום תשלום")}
          </DialogTitle>
          <DialogDescription>
            {done
              ? "מה ההורה קיבל"
              : !context
                ? "טוען..."
                : typing
                  ? "ההורה מקריא את הכרטיס ואתם מקלידים אותו בדף התשלום"
                  : method === "arbox"
                    ? "התאריכים, האימונים והסכום כמו שנמכרו ב-Arbox"
                    : "רישום תשלום"}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4 sm:px-6 sm:pb-6">
          {done?.kind === "paid" ? (
            <PaymentResult result={done.result} isAdmin={isAdmin} onClose={close} />
          ) : done ? (
            <PaymentLinkResult result={done.result} onClose={close} />
          ) : loadError ? (
            <p className="text-sm text-destructive">{loadError}</p>
          ) : !context ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : context.products.length === 0 ? (
            <p className="rounded-xl border p-4 text-sm text-muted-foreground">
              אין מסלולים למכירה בסניף של המתאמן. כדי לרשום לו מסלול כאן, שייכו אותו קודם לסניף שמוכר מסלולים באפליקציה.
            </p>
          ) : (
            <>
              {context.manualCard && (
                <SegmentChoice
                  label="סוג מסלול"
                  options={PLAN_KINDS}
                  value={manualDraft ? "manual" : "catalog"}
                  onChange={chooseKind}
                  disabled={pending}
                />
              )}
              {manualDraft ? (
                <ManualCardFields value={manualDraft} onChange={setManualDraft} problem={manual?.problem ?? null} disabled={pending} />
              ) : (
                <ProductPicker products={context.products} selectedId={productId} onSelect={chooseProduct} disabled={pending} />
              )}
              <PaymentMethodPicker
                methods={methodsFor(context.cardLinksOpen, !manualDraft && isManaged(productId))}
                method={method}
                reference={reference}
                onMethodChange={chooseMethod}
                onReferenceChange={setReference}
                cheque={cheque}
                onChequeChange={setCheque}
                disabled={pending}
              />
              {method === "card" && context.cardEntryOpen && (
                <CardEntryFields
                  idPrefix="sp"
                  entry={cardEntry}
                  onEntryChange={setCardEntry}
                  consent={phoneConsent}
                  onConsentChange={setPhoneConsent}
                  amountLabel={cardAmount === null ? null : shekels(cardAmount)}
                  disabled={pending}
                />
              )}
              {method === "arbox" && arboxTerms && selectedProduct ? (
                <ArboxTermsFields
                  value={arboxTerms}
                  onChange={setArboxTerms}
                  hasSessions={selectedProduct.sessions_total !== null}
                  disabled={pending}
                />
              ) : (
                <>
                  {free && <FreeReasonField idPrefix="sp" value={freeReason} onChange={setFreeReason} disabled={pending} />}
                  <SheetLines>
                    {discount.offered && selectedProduct && (
                      <DiscountFields
                        idPrefix="sp"
                        listPrice={selectedProduct.price_ils}
                        value={discount.draft}
                        onChange={discount.setDraft}
                        problem={discount.problem}
                        disabled={pending}
                      />
                    )}
                    {canChooseStart && (
                      <StartDateLine
                        id="sp-start"
                        value={startsOn}
                        min={context.today}
                        max={context.latestStartOn}
                        hint="היום, או עד 30 יום קדימה אם התשלום מקדים את האימון הראשון."
                        onChange={setStartsOn}
                        disabled={pending}
                      />
                    )}
                    {!typing && (
                      <WhatsAppLine
                        id="sp-wa"
                        label={method === "card" ? "הקישור לתשלום להורה בוואטסאפ" : "אישור וקישור לחתימה בוואטסאפ"}
                        phone={context.parentPhone && formatPhoneToLocal(context.parentPhone)}
                        checked={sendWhatsApp}
                        onChange={setSendWhatsApp}
                        disabled={pending}
                      />
                    )}
                  </SheetLines>
                </>
              )}
            </>
          )}
        </div>
        {!done && context && context.products.length > 0 && (
          <SaleBar
            {...saleAmounts({ price: listPrice, discounted: discount.discount?.amountIls, free })}
            when={
              typing
                ? "המסלול נרשם מיד אחרי החיוב"
                : method === "card"
                  ? "ההורה חותם ומשלם מהקישור, ורק אז המסלול נרשם"
                  : method === "arbox"
                    ? "לפי התאריכים של Arbox"
                    : saleStart({ chosen: canChooseStart ? startsOn : null, queue: context, today: context.today })
            }
            action={
              method === "arbox"
                ? "יצירת המסלול"
                : typing
                  ? "המשך להקלדת הכרטיס"
                  : method === "card"
                    ? "יצירת קישור לתשלום"
                    : "רישום התשלום"
            }
            onSubmit={() => submit(false)}
            blocked={blocked}
            pending={pending}
            note={
              method === "arbox"
                ? "לא תופק קבלה ולא יישלח וואטסאפ: הקבלה והחתימה נמצאות ב-Arbox"
                : method !== "card" && !free
                  ? morningNote(context.morningConfigured)
                  : null
            }
            duplicate={duplicate}
            onConfirmDuplicate={() => submit(true)}
            onCancelDuplicate={() => setDuplicate(null)}
          />
        )}
      </SheetDialogContent>
    </Dialog>
  );
}
