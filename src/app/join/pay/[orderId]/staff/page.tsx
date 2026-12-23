import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { verifyAdmin } from "@/lib/actions/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { isValidUUID } from "@/lib/validations/common";
import { PaymentPage } from "@/features/enrollment/components/PaymentPage";
import { PaymentTotal } from "@/features/enrollment/components/PaymentTotal";
import { StaffCardResult } from "@/features/enrollment/components/staff/StaffCardResult";
import { JoinLead } from "@/features/enrollment/components/ui/JoinCard";
import { openPaymentPage } from "@/features/enrollment/lib/open-payment-page";
import { agreementLink } from "@/features/enrollment/lib/notify";
import { orderPlanName } from "@/lib/plans/manual-card";
import type { Order, PlanProduct } from "@/types/plans";

export const metadata: Metadata = {
  title: "הקלדת כרטיס בשם ההורה | Garden of Eden",
  robots: { index: false, follow: false },
};

interface PageProps {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ declined?: string }>;
}

/**
 * The staff card page: an Admin types the parent's card, read out on the
 * phone, on Pelecard's payment page framed here. It lives under /join/pay so
 * it gets the card page's enforced CSP; anyone but an Admin gets a 404. The
 * order must be one opened for staff card entry (card_entered_by); the
 * parent signs its agreement after the charge, from the confirmation.
 * Pelecard returns here through ./return, and the page then shows the result
 * read from the order.
 */
export default async function StaffCardPage({ params, searchParams }: PageProps) {
  const { orderId } = await params;
  const { declined } = await searchParams;
  if (!isValidUUID(orderId)) notFound();
  const { error } = await verifyAdmin();
  if (error) notFound();

  const db = createAdminClient();
  const { data: order } = (await typedFrom(db, "orders").select("*").eq("id", orderId).maybeSingle()) as {
    data: Order | null;
  };
  if (!order?.card_entered_by) notFound();

  const [{ data: product }, { data: agreement }, { data: typist }] = await Promise.all([
    typedFrom(db, "plan_products").select("name_he").eq("id", order.product_id).maybeSingle() as unknown as Promise<{
      data: Pick<PlanProduct, "name_he"> | null;
    }>,
    typedFrom(db, "enrollment_agreements").select("id, signed_at").eq("order_id", order.id).maybeSingle() as unknown as Promise<{
      data: { id: string; signed_at: string | null } | null;
    }>,
    db.from("profiles").select("full_name").eq("id", order.card_entered_by).maybeSingle(),
  ]);
  const planName = orderPlanName(product?.name_he ?? "מסלול", order);
  // A plain link: a client-side navigation would carry this page's strict CSP into the admin.
  const back = order.profile_id ? `/admin/users/${order.profile_id}` : "/admin/plans";
  const settled = order.status === "paid" || order.status === "refunded" || order.status === "voided";

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-4 text-[15px] text-forest lg:max-w-[1096px] lg:px-7 lg:pt-7">
      <a href={back} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold">
        <ArrowRight className="size-[18px]" aria-hidden />
        חזרה לכרטיס המתאמן
      </a>
      <div className="mt-2 flex flex-col gap-[18px] lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-7 lg:gap-y-5">
        <JoinLead title="הקלדת כרטיס בשם ההורה">
          {!settled && "מה שמוקלד במסגרת נשלח ישר לפלאקארד ולא נשמר אצלנו."}
        </JoinLead>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PaymentTotal
            amount={Number(order.amount_ils)}
            charged={settled}
            planName={planName}
            childName={order.child_name}
            parentName={order.parent_name}
          />
        </div>

        <div className="lg:col-start-1 lg:row-start-2">
          {settled ? (
            <StaffCardResult
              order={order}
              planName={planName}
              typedBy={typist?.full_name ?? null}
              agreement={agreement ? { signed: Boolean(agreement.signed_at), url: agreementLink(agreement.id) } : null}
            />
          ) : order.status === "charging" ? (
            <Warning>
              התשלום בבדיקה מול פלאקארד. אל תחייבו שוב: אם תוך כמה דקות הוא לא מופיע כשולם, לחצו &quot;בדיקה מול
              פלאקארד&quot; ב
              <a href="/admin/orders" className="font-semibold underline underline-offset-[3px]">
                עמוד ההזמנות
              </a>
              .
            </Warning>
          ) : order.status === "failed" ? (
            <Warning>
              ההזמנה הזו נסגרה, למשל כי נוצר אחריה קישור חדש לאותו מתאמן. פתחו הקלדה חדשה מכרטיס המתאמן.
            </Warning>
          ) : (
            <PaymentPage page={await openPaymentPage(order.id, "staff")} declined={declined} offerWhatsApp={false} />
          )}
        </div>
      </div>
    </div>
  );
}

/** Something here needs a second look before anyone charges again. */
function Warning({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2.5 rounded-[14px] border border-attention-border bg-attention px-3.5 py-3 text-[14.5px] text-attention-ink">
      <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
