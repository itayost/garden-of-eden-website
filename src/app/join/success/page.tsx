import { MessageCircle } from "lucide-react";
import { isValidUUID } from "@/lib/validations/common";
import { OrderStatusPoller } from "@/features/enrollment/components/OrderStatusPoller";
import { JoinFrame } from "@/features/enrollment/components/JoinFrame";
import { InfoCard } from "@/features/enrollment/components/ui/NoticeCard";
import { orderOrigin } from "@/features/enrollment/lib/catalog";
import { paymentSteps } from "@/features/enrollment/lib/join-steps";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "התשלום התקבל", robots: { index: false, follow: false } };

interface PageProps {
  searchParams: Promise<{ order?: string }>;
}

export default async function JoinSuccessPage({ searchParams }: PageProps) {
  const { order } = await searchParams;
  const { branch, fromLink } = await orderOrigin(order);
  return (
    <JoinFrame branch={branch} narrow>
      {order && isValidUUID(order) ? (
        <OrderStatusPoller orderId={order} steps={paymentSteps(fromLink)} />
      ) : (
        <InfoCard icon={MessageCircle}>אישור התשלום יגיע בוואטסאפ.</InfoCard>
      )}
    </JoinFrame>
  );
}
