"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Form, FormRequiredLegend } from "@/components/ui/form";
import { enrollmentSchema, type EnrollmentInput } from "@/lib/validations/enrollment";
import type { PlanProduct } from "@/types/plans";
import type { RenewalLocks } from "@/lib/plans/bound-renewal";
import { startLine } from "@/lib/plans/next-plan-start";
import type { PlanStart } from "@/lib/plans/plan-queue";
import { formatIls } from "@/lib/utils/money";
import { israelToday } from "@/lib/utils/tasks";
import type { BranchTerms } from "../../../../content/terms";
import { catalogRow, PER_MONTH } from "../lib/catalog-rows";
import { detailsOf, ENROLLMENT_DETAILS } from "../lib/detail-fields";
import { JOIN_STEPS } from "../lib/join-steps";
import { AgreementDeclarations } from "./AgreementDeclarations";
import { AgreementLayout, AgreementTitle, TextButton } from "./form/AgreementLayout";
import { EnrollmentDetails } from "./form/EnrollmentDetails";
import { SignatureCard } from "./form/SignatureCard";
import { useAgreementSteps } from "./form/use-agreement-steps";
import { CardTitle, JoinCard, SummaryList, type SummaryItem } from "./ui/JoinCard";
import { JoinSteps } from "./ui/JoinSteps";

interface EnrollmentFormProps {
  product: PlanProduct;
  /** The תקנון of the branch the product is sold at. */
  terms: BranchTerms;
  prefill?: Partial<EnrollmentInput>;
  /** Renewal: child fields taken from the account, shown read-only. */
  locks?: RenewalLocks;
  /** Renewal: when a Plan bought now starts, behind what is already paid. */
  nextStart?: PlanStart;
  renewalToken?: string;
  /** Said above the details: what a renewal link filled in. */
  notice?: React.ReactNode;
  /** Back to the catalog, with what was typed so far. */
  onChangePlan: (typed: Partial<EnrollmentInput>) => void;
  onSubmit: (input: EnrollmentInput) => Promise<{ error?: string }>;
}

/** The details, then the declarations and the signature, for the plan picked. */
export function EnrollmentForm({
  product,
  terms,
  prefill,
  locks,
  nextStart = { kind: "today" },
  renewalToken,
  notice,
  onChangePlan,
  onSubmit,
}: EnrollmentFormProps) {
  const [loading, setLoading] = useState(false);

  // Back from the card page can restore this page from the back/forward
  // cache with the submit still spinning; a restored page starts idle.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setLoading(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // The schema transforms phones and the photo answer, so its output type
  // differs from the field values. raw: true makes the resolver validate with
  // the full schema but hand the untouched field values to onSubmit, which is
  // what the action re-parses. Without it the parsed output (null email,
  // boolean photo consent) fails the input schema on the server.
  const form = useForm<EnrollmentInput>({
    resolver: zodResolver(enrollmentSchema, undefined, { raw: true }),
    defaultValues: {
      productId: product.id,
      renewalToken,
      parentName: "",
      parentIdNumber: "",
      payerPhone: "",
      loginPhone: "",
      email: "",
      childName: "",
      childBirthdate: "",
      medicalNotes: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      declaresHealthy: false,
      acceptsTerms: false,
      authorizesPayment: false,
      photoConsent: undefined,
      childGender: undefined,
      signatureName: "",
      ...prefill,
    },
  });
  const { step, headingRef, toSign, toDetails, onInvalid } = useAgreementSteps(form, ENROLLMENT_DETAILS);
  const [childName, parentName] = useWatch({ control: form.control, name: ["childName", "parentName"] });

  const submit = async (input: EnrollmentInput) => {
    setLoading(true);
    try {
      const result = await onSubmit(input);
      if (result.error) {
        toast.error(result.error);
        setLoading(false);
      }
      // On success the caller loads the card page; the spinner stays until it does.
    } catch (error) {
      console.error("[enrollment] submit failed:", error);
      toast.error("שגיאה בשליחת הטופס. נסו שוב.");
      setLoading(false);
    }
  };

  const signing = step === "sign";
  const handleSubmit = (event: FormEvent) => {
    if (signing) return form.handleSubmit(submit, onInvalid)(event);
    event.preventDefault();
    return toSign();
  };

  const today = israelToday();
  const price = formatIls(product.price_ils);
  const start = startLine(product.kind, nextStart, today);
  const summary: SummaryItem[] = [
    ...(signing ? [{ label: "חניך/ה", value: childName }] : []),
    { label: "סוג מסלול", value: product.name_he },
    { label: "תאריך תחילה", value: start.value },
    { label: "אמצעי תשלום", value: "כרטיס אשראי" },
    { label: "עלות", value: price, big: true },
  ];
  const summaryBody = (
    <>
      <SummaryList items={summary} />
      {start.note && <p className="text-sm text-muted-foreground">{start.note}</p>}
    </>
  );
  const changePlan = <TextButton onClick={() => onChangePlan(detailsOf(form.getValues()))}>שינוי מסלול</TextButton>;

  return (
    <Form {...form}>
      <AgreementLayout
        onSubmit={handleSubmit}
        loading={loading}
        submitLabel={signing ? `המשך לתשלום ${price}` : "המשך לחתימה"}
        loadingLabel="מעבירים לתשלום..."
        bar={
          signing ? (
            <span className="text-sm font-semibold">{product.name_he}</span>
          ) : (
            <>
              <span className="block truncate text-[13px] text-muted-foreground">{product.name_he}</span>
              <span className="block text-[19px] font-extrabold">{price}</span>
            </>
          )
        }
        side={
          <>
            <div className="flex min-h-11 items-center justify-between gap-3">
              <CardTitle>פרטי המסלול הנרכש</CardTitle>
              {!signing && changePlan}
            </div>
            {summaryBody}
          </>
        }
      >
        <JoinSteps steps={JOIN_STEPS} current={signing ? 2 : 1} />
        {signing ? (
          <>
            <AgreementTitle headingRef={headingRef} end={<TextButton onClick={toDetails} disabled={loading}>חזרה לפרטים</TextButton>}>
              הצהרות וחתימה
            </AgreementTitle>
            <JoinCard className="lg:hidden">
              <CardTitle>פרטי המסלול הנרכש</CardTitle>
              {summaryBody}
            </JoinCard>
            <AgreementDeclarations control={form.control} disabled={loading} terms={terms} />
            <SignatureCard control={form.control} disabled={loading} typedName={parentName.trim()} />
          </>
        ) : (
          <>
            <AgreementTitle headingRef={headingRef} end={<FormRequiredLegend className="text-[13.5px]" />}>
              הסכם התקשרות והרשמה
            </AgreementTitle>
            {notice}
            <JoinCard className="gap-1 py-3 lg:hidden">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-[13px] text-muted-foreground">המסלול שנבחר</span>
                  <span className="block text-[16.5px] font-bold leading-snug">
                    {product.name_he} · {price}
                    {catalogRow(product).perMonth && ` ${PER_MONTH}`}
                  </span>
                </div>
                {changePlan}
              </div>
              {start.note && <p className="text-sm text-muted-foreground">{start.note}</p>}
            </JoinCard>
            <EnrollmentDetails control={form.control} locks={locks} today={today} disabled={loading} />
          </>
        )}
      </AgreementLayout>
    </Form>
  );
}
