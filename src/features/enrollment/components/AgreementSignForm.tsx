"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Form, FormRequiredLegend } from "@/components/ui/form";
import { formatPhoneToLocal } from "@/lib/validations/common";
import { signAgreementSchema, type SignAgreementInput } from "@/lib/validations/agreement-sign";
import type { EnrollmentAgreement } from "@/types/plans";
import { ddmmyyyy } from "@/lib/plans/confirmation-copy";
import { formatIls } from "@/lib/utils/money";
import { israelToday } from "@/lib/utils/tasks";
import type { BranchTerms } from "../../../../content/terms";
import { signAgreementAction } from "../lib/actions/sign-agreement";
import { SIGN_DETAILS } from "../lib/detail-fields";
import { LINK_STEPS, LINK_STEPS_PAID } from "../lib/join-steps";
import { AgreementDeclarations } from "./AgreementDeclarations";
import { AgreementLayout, AgreementTitle, TextButton } from "./form/AgreementLayout";
import { LinkDetails } from "./form/LinkDetails";
import { SignatureCard } from "./form/SignatureCard";
import { useAgreementSteps } from "./form/use-agreement-steps";
import { JoinCard, SummaryList } from "./ui/JoinCard";
import { JoinSteps } from "./ui/JoinSteps";

/** What the page says before the form, by how the Plan is paid. */
const INTRO = {
  paid: "התשלום התקבל. נשארו כמה פרטים שרק אתם יכולים למלא, ההצהרות והחתימה.",
  card: "כמה פרטים שרק אתם יכולים למלא, ההצהרות והחתימה. אחרי החתימה עוברים לתשלום באשראי.",
  free: "המסלול ניתן ללא תשלום. נשארו כמה פרטים שרק אתם יכולים למלא, ההצהרות והחתימה.",
} as const;

/**
 * The parent's half of a staff-opened agreement: what the staff could not
 * know, then the declarations and the signature, on the same two screens as
 * the online sign-up. The page turns into the printable copy once signed.
 */
export function AgreementSignForm({
  agreement,
  token,
  payment,
  terms,
}: {
  agreement: EnrollmentAgreement;
  token: string;
  /** The תקנון of the branch the Plan is sold at, with its catalog's validity (branchTermsWithCatalog). */
  terms: BranchTerms;
  /**
   * paid: taken by staff. card: a Payment link, the card comes after signing.
   * free: given without charging, nothing is paid or authorized.
   */
  payment: "paid" | "card" | "free";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const form = useForm<SignAgreementInput>({
    resolver: zodResolver(signAgreementSchema, undefined, { raw: true }),
    defaultValues: {
      agreementId: agreement.id,
      token,
      parentName: agreement.parent_name === "הורה" ? "" : agreement.parent_name,
      parentIdNumber: "",
      parentEmail: agreement.parent_email ?? "",
      childBirthdate: agreement.child_birthdate ?? "",
      medicalNotes: agreement.medical_notes ?? "",
      emergencyContactName: agreement.emergency_contact_name ?? "",
      emergencyContactPhone: formatPhoneToLocal(agreement.emergency_contact_phone),
      declaresHealthy: false,
      acceptsTerms: false,
      // Nothing is charged on a free Plan: the box is hidden and the server stores false.
      authorizesPayment: payment === "free",
      photoConsent: undefined,
      childGender: undefined,
      signatureName: "",
    },
  });

  const { step, headingRef, toSign, toDetails, onInvalid } = useAgreementSteps(form, SIGN_DETAILS);

  const submit = async (input: SignAgreementInput) => {
    setLoading(true);
    try {
      const result = await signAgreementAction(input);
      if ("error" in result) {
        toast.error(result.error);
        setLoading(false);
        return;
      }
      toast.success("תודה, ההסכם נחתם");
      // A Payment link goes on to the card page, with a full load for its CSP.
      if (result.payUrl) window.location.assign(result.payUrl);
      else router.refresh();
    } catch {
      toast.error("שגיאה בשליחה. נסו שוב.");
      setLoading(false);
    }
  };

  const signing = step === "sign";
  const handleSubmit = (event: FormEvent) => {
    if (signing) return form.handleSubmit(submit, onInvalid)(event);
    event.preventDefault();
    return toSign();
  };

  const price = formatIls(Number(agreement.plan_price_ils));
  const summary = (
    <SummaryList
      items={[
        { label: "חניך/ה", value: agreement.child_name },
        { label: "מסלול", value: agreement.plan_name },
        { label: "תחילה", value: ddmmyyyy(agreement.plan_start_on) },
        {
          label: payment === "paid" ? "שולם ב" : "תשלום",
          value: payment === "card" ? "כרטיס אשראי, אחרי החתימה" : agreement.payment_method,
        },
        { label: "מחיר", value: price, big: true },
      ]}
    />
  );

  return (
    <Form {...form}>
      <AgreementLayout
        onSubmit={handleSubmit}
        loading={loading}
        submitLabel={signing ? "חתימה על ההסכם" : "המשך לחתימה"}
        loadingLabel="שולחים את החתימה..."
        side={summary}
      >
        <JoinSteps steps={payment === "card" ? LINK_STEPS : LINK_STEPS_PAID} current={signing ? 1 : 0} />
        {signing ? (
          <>
            <AgreementTitle
              headingRef={headingRef}
              end={
                <TextButton onClick={toDetails} disabled={loading}>
                  חזרה לפרטים
                </TextButton>
              }
            >
              הצהרות וחתימה
            </AgreementTitle>
            <JoinCard className="lg:hidden">{summary}</JoinCard>
            <AgreementDeclarations
              control={form.control}
              disabled={loading}
              showPayment={payment !== "free"}
              terms={terms}
            />
            <SignatureCard control={form.control} disabled={loading} />
          </>
        ) : (
          <>
            <div className="space-y-2">
              <AgreementTitle headingRef={headingRef}>חתימה על הסכם ההרשמה</AgreementTitle>
              <p className="text-pretty text-[14.5px] text-muted-foreground">{INTRO[payment]}</p>
            </div>
            <JoinCard className="lg:hidden">{summary}</JoinCard>
            <FormRequiredLegend className="text-[13.5px]" />
            <LinkDetails control={form.control} today={israelToday()} disabled={loading} />
          </>
        )}
      </AgreementLayout>
    </Form>
  );
}
