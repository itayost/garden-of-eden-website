import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STAFF_PHONE } from "@/lib/whatsapp/site-numbers";

/** The staff's own WhatsApp: a person answers about a payment or an agreement. */
export const JOIN_WHATSAPP_URL = `https://wa.me/${STAFF_PHONE}`;

/** The way out of a screen with nothing else to press. */
export function WhatsAppButton({ label = "שאלה בוואטסאפ", main = false }: { label?: string; main?: boolean }) {
  return (
    <Button asChild variant={main ? "brand" : "soft"} className="h-12 w-full rounded-xl text-base">
      <a href={JOIN_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
        <MessageCircle className="size-[19px]" aria-hidden />
        <span>
          {label} <bdi dir="ltr">052-577-9446</bdi>
        </span>
      </a>
    </Button>
  );
}
