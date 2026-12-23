import { declineMessage } from "@/lib/payments/pelecard-page-mapping";
import type { PaymentPageView } from "../lib/open-payment-page";
import { FullLoadGuard } from "./FullLoadGuard";
import { PelecardFrame } from "./PelecardFrame";
import { JoinCard } from "./ui/JoinCard";
import { ErrorNote, InfoCard } from "./ui/NoticeCard";
import { WhatsAppButton } from "./ui/WhatsAppButton";

interface PaymentPageProps {
  page: PaymentPageView;
  declined: string | undefined;
  /** False on the staff page: the button writes to us. */
  offerWhatsApp?: boolean;
}

/**
 * Pelecard's page for one order, or why it did not open. A card declined a
 * moment ago is said above the fresh page.
 */
export function PaymentPage({ page, declined, offerWhatsApp = true }: PaymentPageProps) {
  const code = declined && /^\d{3}$/.test(declined) ? declined : null;
  return (
    <FullLoadGuard>
      <div className="space-y-3">
        {code && <ErrorNote>{declineMessage(code)}</ErrorNote>}
        {page.kind === "frame" ? (
          <JoinCard className="p-2 lg:p-3">
            <PelecardFrame url={page.url} />
          </JoinCard>
        ) : (
          <InfoCard action={page.whatsapp && offerWhatsApp && <WhatsAppButton />}>{page.text}</InfoCard>
        )}
      </div>
    </FullLoadGuard>
  );
}
