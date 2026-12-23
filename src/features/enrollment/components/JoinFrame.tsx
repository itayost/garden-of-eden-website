import Link from "next/link";
import Image from "next/image";
import { MessageCircle } from "lucide-react";
import type { LandingBranch } from "@/lib/branches/landing-branches";
import { JOIN_WHATSAPP_URL } from "./ui/WhatsAppButton";

/** Where the footer's תקנון link goes: the branch's own terms, or the list of them. */
export const termsHref = (branch: LandingBranch | null) =>
  branch ? `/join/terms?branch=${branch.key}` : "/join/terms";

/** The page's width: one column on a phone, room for a side card on a computer. */
const COLUMN = "mx-auto w-full max-w-2xl px-4 lg:max-w-[1096px] lg:px-7";

/**
 * The /join pages' frame, most often opened on a phone from a WhatsApp link.
 * The header names the branch the parent is buying at and leads back to its
 * landing page; the footer links that branch's terms. With no branch known,
 * it names none. `narrow` is for a screen that says one thing.
 */
export function JoinFrame({
  branch,
  narrow = false,
  children,
}: {
  branch: LandingBranch | null;
  narrow?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col text-[15px] text-forest">
      <header className="sticky top-0 z-40 border-b border-forest/12 bg-paper">
        <div className={`${COLUMN} flex h-16 items-center justify-between gap-3`}>
          <Link href={branch?.path ?? "/"} className="flex min-h-11 items-center gap-2.5">
            <Image src="/auth/logo-dark.webp" alt="" width={38} height={42} className="h-[42px] w-[38px] object-contain" />
            <span className="leading-tight">
              <span dir="ltr" className="block text-[15px] font-extrabold">GARDEN OF EDEN</span>
              {branch && <span className="block text-[13px] text-muted-foreground">סניף {branch.nameHe}</span>}
            </span>
          </Link>
          <a
            href={JOIN_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-forest/12 bg-white font-semibold transition-colors hover:bg-forest/5 lg:px-4"
          >
            <MessageCircle className="size-5" aria-hidden />
            <span className="sr-only lg:not-sr-only">שאלה בוואטסאפ</span>
          </a>
        </div>
      </header>
      <div className={`${COLUMN} flex-1 pb-7 pt-[18px] lg:pb-10 lg:pt-7`}>
        {narrow ? <div className="mx-auto max-w-lg">{children}</div> : children}
      </div>
      <footer className="flex justify-center gap-5 border-t border-forest/12 px-4 py-2 text-[13.5px] text-muted-foreground">
        {[
          { href: termsHref(branch), label: "תקנון" },
          { href: "/cancellation-policy", label: "מדיניות ביטול" },
          { href: "/privacy-policy", label: "פרטיות" },
        ].map((link) => (
          <Link key={link.label} href={link.href} className="inline-flex min-h-11 items-center underline underline-offset-[3px]">
            {link.label}
          </Link>
        ))}
      </footer>
    </div>
  );
}
