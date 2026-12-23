import { Inbox } from "lucide-react";
import { NoticeCard } from "./ui/NoticeCard";
import { WhatsAppButton } from "./ui/WhatsAppButton";

/** A branch, or every branch, with nothing on sale. */
export function NoPlansNotice() {
  return (
    <NoticeCard icon={Inbox} title="אין כרגע מסלולים פתוחים להרשמה" action={<WhatsAppButton />}>
      דברו איתנו בוואטסאפ.
    </NoticeCard>
  );
}
