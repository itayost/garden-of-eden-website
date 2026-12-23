import { planTokenSecret } from "@/lib/plans/token-secret";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, FileText, Link2Off } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatIls } from "@/lib/utils/money";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { verifyAgreementToken } from "@/lib/plans/agreement-token";
import { isValidUUID } from "@/lib/validations/common";
import { AgreementPrintable } from "@/features/enrollment/components/AgreementPrintable";
import { AgreementSignForm } from "@/features/enrollment/components/AgreementSignForm";
import { awaitsCard, payPath } from "@/lib/plans/payment-link";
import type { EnrollmentAgreement, Order } from "@/types/plans";
import { paidNothing } from "@/lib/plans/paid";
import { landingBranchOf } from "@/features/enrollment/lib/catalog";
import { soldValidity, type SoldOrder } from "@/lib/plans/sold-validity";
import { branchTermsWithCatalog } from "../../../../../content/terms";
import { JoinFrame } from "@/features/enrollment/components/JoinFrame";
import { JoinSteps } from "@/features/enrollment/components/ui/JoinSteps";
import { NoticeCard } from "@/features/enrollment/components/ui/NoticeCard";
import { WhatsAppButton } from "@/features/enrollment/components/ui/WhatsAppButton";
import { LINK_STEPS, LINK_STEPS_PAID } from "@/features/enrollment/lib/join-steps";

export const metadata: Metadata = { title: "הסכם הרשמה", robots: { index: false, follow: false } };

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}

/**
 * The parent's page. Public URL, guarded by the HMAC in the WhatsApp link.
 * Until the parent signs (a staff-opened agreement) it is the signing form;
 * afterwards it is the printable copy, with the receipt when one exists.
 */
export default async function AgreementPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { t } = await searchParams;
  const secret = planTokenSecret();
  if (!isValidUUID(id) || !t || !verifyAgreementToken(id, t, secret)) notFound();

  const db = createAdminClient();
  const { data: row } = (await typedFrom(db, "enrollment_agreements")
    .select(
      "*, order:orders(id, morning_document_url, status, payment_link_by, amount_ils, branch_id, terms_sessions_total, terms_duration_days, sold_duration_days, sold_sessions_total, product:plan_products(name_he, duration_days, sessions_total), plans:trainee_plans!trainee_plans_order_id_fkey(duration_days))",
    )
    .eq("id", id)
    .maybeSingle()) as {
    data:
      | (EnrollmentAgreement & {
          order:
            | (Pick<Order, "id" | "morning_document_url" | "status" | "payment_link_by" | "amount_ils" | "branch_id"> &
                SoldOrder)
            | null;
        })
      | null;
  };
  if (!row) notFound();
  const { order, ...data } = row;
  const branch = await landingBranchOf(db, order?.branch_id ?? null);

  // A Payment link replaced by a newer one (or otherwise closed) is not signed here.
  if (!data.signed_at && order?.payment_link_by && order.status === "failed") {
    return (
      <JoinFrame branch={branch} narrow>
        <NoticeCard icon={Link2Off} as="h1" title="הקישור הזה הוחלף" action={<WhatsAppButton />}>
          נשלח אליכם קישור חדש לתשלום. השתמשו בקישור האחרון שקיבלתם בוואטסאפ.
        </NoticeCard>
      </JoinFrame>
    );
  }

  if (!data.signed_at) {
    const payment = order && awaitsCard(order) ? "card" : order && paidNothing(order) ? "free" : "paid";
    // The parent signs for this sale only, on the validity it was sold on.
    const sold = soldValidity(order);
    const terms = branchTermsWithCatalog(branch?.key, sold ? [sold] : []);
    return (
      <JoinFrame branch={branch}>
        <AgreementSignForm agreement={data} token={t} payment={payment} terms={terms} />
      </JoinFrame>
    );
  }

  const awaiting = order && awaitsCard(order);
  return (
    <JoinFrame branch={branch}>
      <div className="mx-auto max-w-2xl space-y-[18px]">
        <div className="space-y-[18px] print:hidden">
          <JoinSteps steps={awaiting ? LINK_STEPS : LINK_STEPS_PAID} current={2} />
          <header className="space-y-2.5">
            <div className="flex items-center gap-3">
              <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-done text-done-ink">
                <Check className="size-[22px]" strokeWidth={2.6} />
              </span>
              <h1 className="text-2xl font-extrabold leading-tight">ההסכם חתום ושמור</h1>
            </div>
            <p className="text-[14.5px] text-muted-foreground">זה העותק שלכם. אפשר להדפיס או לשמור את הדף.</p>
          </header>
          {awaiting && (
            <Button asChild variant="brand" className="h-[50px] w-full rounded-xl text-base">
              {/* A plain link: the card page needs a full load for its CSP. */}
              <a href={payPath(order.id)}>להמשך לתשלום {formatIls(Number(order.amount_ils))}</a>
            </Button>
          )}
          {order?.morning_document_url && (
            <Button asChild variant="soft" className="h-[50px] w-full rounded-xl text-base">
              <a href={order.morning_document_url} target="_blank" rel="noreferrer">
                <FileText className="size-[19px]" aria-hidden />
                החשבונית שלכם
              </a>
            </Button>
          )}
        </div>
        <AgreementPrintable agreement={data} branchName={branch?.nameHe ?? null} />
      </div>
    </JoinFrame>
  );
}
