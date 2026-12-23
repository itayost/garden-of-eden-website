"use client";

import Link from "next/link";
import { ChevronDown, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CallLink } from "@/features/call-reminders/components/CallLink";
import type { ContactLabel } from "../lib/contacts";

/** Icons alone until the screen is wide enough for the words. */
const BUTTON_CLASS =
  "h-11 min-w-11 rounded-xl border border-forest/15 bg-card px-3 font-bold text-forest hover:bg-chip max-xl:w-11 max-xl:gap-0 max-xl:px-0 max-xl:text-[0px] max-xl:has-[>svg]:px-0";

/** A call to whoever writes, and their page: the trainee, a parent's child (a menu for several) or the lead. */
export function ContactLinks({ contact }: { contact: ContactLabel }) {
  const { pages } = contact;
  return (
    <>
      <CallLink target={null} phone={contact.localPhone} contactName={contact.name} variant="button" className={BUTTON_CLASS} />
      {pages.length === 1 && (
        <Button variant="outline" className={BUTTON_CLASS} asChild>
          <Link href={pages[0].href} aria-label={pages[0].label}>
            <UserRound aria-hidden="true" />
            {pages[0].label}
          </Link>
        </Button>
      )}
      {pages.length > 1 && (
        <DropdownMenu dir="rtl">
          <DropdownMenuTrigger asChild>
            <Button variant="outline" aria-label="לדפי הילדים" className={BUTTON_CLASS}>
              <UserRound aria-hidden="true" />
              לדפי הילדים
              <ChevronDown className="max-xl:hidden" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44 rounded-xl">
            {pages.map((page) => (
              <DropdownMenuItem key={page.href} className="min-h-11 rounded-lg" asChild>
                <Link href={page.href}>{page.label}</Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </>
  );
}
