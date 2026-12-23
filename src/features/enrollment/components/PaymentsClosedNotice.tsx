import { Clock } from "lucide-react";
import { NoticeCard } from "./ui/NoticeCard";
import { WhatsAppButton } from "./ui/WhatsAppButton";

/** Shown instead of the signup form and the card form while online payments are closed. */
export function PaymentsClosedNotice() {
  return (
    <NoticeCard icon={Clock} title="ההרשמה באתר תיפתח בקרוב" action={<WhatsAppButton label="להרשמה בוואטסאפ" main />}>
      בינתיים נשמח לרשום אתכם בוואטסאפ: בוחרים מסלול, ואנחנו שולחים את ההסכם ואת פרטי התשלום.
    </NoticeCard>
  );
}
