import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Phone } from "lucide-react";
import { verifyAdmin } from "@/lib/actions/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { typedFrom } from "@/lib/supabase/helpers";
import { isValidUUID } from "@/lib/validations/common";
import { FullLoadGuard } from "@/features/enrollment/components/FullLoadGuard";
import { PelecardFrame } from "@/features/enrollment/components/PelecardFrame";
import { StaffCardResult } from "@/features/enrollment/components/staff/StaffCardResult";
import { openPaymentPage } from "@/features/enrollment/lib/open-payment-page";
import { agreementLink } from "@/features/enrollment/lib/notify";
import { declineMessage } from "@/lib/payments/pelecard-page-mapping";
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
  const amount = Number(order.amount_ils);
  const settled = order.status === "paid" || order.status === "refunded" || order.status === "voided";

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 pb-16 pt-6 sm:pt-10">
      <a href={back} className="inline-flex items-center gap-1 text-sm font-medium text-black/70 underline">
        <ArrowRight className="h-4 w-4" />
        חזרה לכרטיס המתאמן
      </a>
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
          <Phone className="h-6 w-6" />
          הקלדת כרטיס בשם ההורה
        </h1>
        {!settled && <p className="mt-1 text-sm text-black/60">מה שמוקלד במסגרת נשלח ישר לפלאקארד ולא נשמר אצלנו.</p>}
      </header>

      <section className="rounded-2xl border bg-white p-4">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-black/60">מסלול</dt>
          <dd className="font-medium">{planName}</dd>
          <dt className="text-black/60">חניך/ה</dt>
          <dd className="font-medium">{order.child_name}</dd>
          <dt className="text-black/60">משלם/ת</dt>
          <dd className="font-medium">{order.parent_name}</dd>
          <dt className="text-black/60">לתשלום</dt>
          <dd className="text-xl font-bold">₪{amount.toLocaleString("he-IL")}</dd>
        </dl>
      </section>

      {settled ? (
        <StaffCardResult
          order={order}
          planName={planName}
          typedBy={typist?.full_name ?? null}
          agreement={agreement ? { signed: Boolean(agreement.signed_at), url: agreementLink(agreement.id) } : null}
        />
      ) : order.status === "charging" ? (
        <Notice>
          התשלום בבדיקה מול פלאקארד. אל תחייבו שוב: אם תוך כמה דקות הוא לא מופיע כשולם, לחצו &quot;בדיקה מול
          פלאקארד&quot; ב<a href="/admin/orders" className="underline">עמוד ההזמנות</a>.
        </Notice>
      ) : order.status === "failed" ? (
        <Notice>ההזמנה הזו נסגרה, למשל כי נוצר אחריה קישור חדש לאותו מתאמן. פתחו הקלדה חדשה מכרטיס המתאמן.</Notice>
      ) : (
        <CardFrame orderId={order.id} declined={declined} />
      )}
    </div>
  );
}

async function CardFrame({ orderId, declined }: { orderId: string; declined: string | undefined }) {
  const page = await openPaymentPage(orderId, "staff");
  const declinedCode = declined && /^\d{3}$/.test(declined) ? declined : null;
  return (
    <section className="rounded-2xl border bg-white p-4 sm:p-6">
      <FullLoadGuard>
        {declinedCode && (
          <p role="alert" className="mb-4 rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
            {declineMessage(declinedCode)}
          </p>
        )}
        {page.kind === "frame" ? (
          <PelecardFrame url={page.url} />
        ) : (
          <p className="py-6 text-center text-sm text-black/70">{page.text}</p>
        )}
      </FullLoadGuard>
    </section>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <section className="rounded-2xl border bg-white p-4 text-sm text-black/70">{children}</section>;
}
