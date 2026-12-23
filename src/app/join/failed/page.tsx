import Link from "next/link";
import { CircleX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { JoinFrame } from "@/features/enrollment/components/JoinFrame";
import { JoinSteps } from "@/features/enrollment/components/ui/JoinSteps";
import { NoticeCard } from "@/features/enrollment/components/ui/NoticeCard";
import { WhatsAppButton } from "@/features/enrollment/components/ui/WhatsAppButton";
import { orderOrigin } from "@/features/enrollment/lib/catalog";
import { paymentSteps } from "@/features/enrollment/lib/join-steps";
import { joinHref } from "@/lib/branches/landing-branches";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "התשלום לא הושלם", robots: { index: false, follow: false } };

interface PageProps {
  searchParams: Promise<{ order?: string }>;
}

export default async function JoinFailedPage({ searchParams }: PageProps) {
  const { branch, fromLink } = await orderOrigin((await searchParams).order);
  const steps = paymentSteps(fromLink);
  return (
    <JoinFrame branch={branch} narrow>
      <div className="space-y-[18px]">
        <JoinSteps steps={steps} current={steps.length - 1} />
        <NoticeCard
          icon={CircleX}
          tone="danger"
          as="h1"
          title="התשלום לא הושלם"
          action={
            <div className="space-y-3">
              <Button asChild variant="brand" className="h-[50px] w-full rounded-xl text-base">
                <Link href={branch ? joinHref(branch.key) : "/join"}>חזרה לבחירת מסלול</Link>
              </Button>
              <WhatsAppButton />
            </div>
          }
        >
          לא חויבתם. אפשר לנסות שוב או לדבר איתנו בוואטסאפ.
        </NoticeCard>
      </div>
    </JoinFrame>
  );
}
