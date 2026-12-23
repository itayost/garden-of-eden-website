import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FilePenLine, ShieldCheck } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { isValidUUID } from "@/lib/validations/common";
import { PaymentsClosedNotice } from "@/features/enrollment/components/PaymentsClosedNotice";
import { PaymentPage } from "@/features/enrollment/components/PaymentPage";
import { PaymentTotal } from "@/features/enrollment/components/PaymentTotal";
import { JoinSteps } from "@/features/enrollment/components/ui/JoinSteps";
import { NoticeCard } from "@/features/enrollment/components/ui/NoticeCard";
import { WhatsAppButton } from "@/features/enrollment/components/ui/WhatsAppButton";
import { paymentSteps } from "@/features/enrollment/lib/join-steps";
import { openPaymentPage } from "@/features/enrollment/lib/open-payment-page";
import { canPayOnline } from "@/lib/payments/online-payments";
import { orderPlanName } from "@/lib/plans/manual-card";
import type { Order, PlanProduct } from "@/types/plans";
import { landingBranchOf } from "@/features/enrollment/lib/catalog";
import { JoinFrame } from "@/features/enrollment/components/JoinFrame";
import { joinHref } from "@/lib/branches/landing-branches";

export const metadata: Metadata = {
  title: "תשלום מאובטח | Garden of Eden",
  robots: { index: false, follow: false },
};

interface PageProps {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ declined?: string }>;
}

/**
 * The card page for one order. The parent pays on Pelecard's payment page,
 * framed here; the order id is the only thing in the URL, and the amount and
 * the plan come from the row, never from the client. A paid order goes
 * straight to the confirmation, a failed one to a retry. A decline returns
 * here with its code and a fresh Pelecard page.
 */
export default async function PayPage({ params, searchParams }: PageProps) {
  const { orderId } = await params;
  const { declined } = await searchParams;
  if (!isValidUUID(orderId)) notFound();

  const db = createAdminClient();
  const { data: order } = (await typedFrom(db, "orders")
    .select("id, status, amount_ils, child_name, parent_name, product_id, branch_id, terms_sessions_total, terms_duration_days, payment_link_by, agreements:enrollment_agreements(signed_at)")
    .eq("id", orderId)
    .maybeSingle()) as {
    data:
      | (Pick<
          Order,
          | "id"
          | "status"
          | "amount_ils"
          | "child_name"
          | "parent_name"
          | "product_id"
          | "branch_id"
          | "terms_sessions_total"
          | "terms_duration_days"
          | "payment_link_by"
        > & {
          agreements: { signed_at: string | null }[] | null;
        })
      | null;
  };
  if (!order) notFound();
  if (order.status === "paid" || order.status === "charging") redirect(`/join/success?order=${order.id}`);
  if (order.status === "failed") redirect(`/join/failed?order=${order.id}`);
  const branch = await landingBranchOf(db, order.branch_id);

  // A Payment link is signed before the card; the charge refuses an unsigned one too.
  // The signing link is never derived here: the order id must not unlock the agreement.
  const agreement = order.agreements?.[0];
  if (agreement && !agreement.signed_at) {
    return (
      <JoinFrame branch={branch} narrow>
        <NoticeCard icon={FilePenLine} as="h1" title="קודם חותמים על ההסכם" action={<WhatsAppButton />}>
          פתחו את הקישור שקיבלתם בוואטסאפ, חתמו על ההסכם, ומשם תעברו לתשלום.
        </NoticeCard>
      </JoinFrame>
    );
  }

  const { data: product } = (await typedFrom(db, "plan_products")
    .select("name_he")
    .eq("id", order.product_id)
    .maybeSingle()) as { data: Pick<PlanProduct, "name_he"> | null };

  const page = (await canPayOnline()) ? await openPaymentPage(order.id) : null;
  const steps = paymentSteps(Boolean(order.payment_link_by));

  return (
    <JoinFrame branch={branch}>
      <div className="flex flex-col gap-[18px] lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-7 lg:gap-y-5">
        <div className="space-y-[18px]">
          <JoinSteps steps={steps} current={steps.length - 1} />
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold leading-tight lg:text-[28px]">
            <ShieldCheck className="size-7 shrink-0" aria-hidden />
            תשלום מאובטח
          </h1>
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PaymentTotal
            amount={Number(order.amount_ils)}
            planName={orderPlanName(product?.name_he ?? "מסלול", order)}
            childName={order.child_name}
            parentName={order.parent_name}
          >
            המחיר כולל מע&quot;מ. ההסכם נחתם;{" "}
            {/* A plain link: a client-side navigation would carry this page's strict CSP to /join. */}
            <a
              href={branch ? joinHref(branch.key) : "/join"}
              className="font-semibold text-forest underline underline-offset-[3px]"
            >
              חזרה לבחירת מסלול
            </a>{" "}
            מתחילה הרשמה חדשה.
          </PaymentTotal>
        </div>

        <div className="lg:col-start-1 lg:row-start-2">
          {page ? <PaymentPage page={page} declined={declined} /> : <PaymentsClosedNotice />}
        </div>
      </div>
    </JoinFrame>
  );
}
