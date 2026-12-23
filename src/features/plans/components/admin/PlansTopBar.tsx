"use client";

import Link from "next/link";
import { ListTree, MoreHorizontal, ReceiptText } from "lucide-react";
import { TOP_BAR_WIDE_CLASS } from "@/components/layout/TopBarActions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface PlansLinksProps {
  /** Admins edit the catalog. */
  showCatalog: boolean;
  /** Admins and Branch managers see the orders. */
  showOrders: boolean;
}

const LINKS = [
  { key: "showCatalog", href: "/admin/plans/products", label: "קטלוג", Icon: ListTree },
  { key: "showOrders", href: "/admin/orders", label: "הזמנות", Icon: ReceiptText },
] as const;

/** The pages beside this one, in the top bar of a computer. */
export function PlansTopLinks(props: PlansLinksProps) {
  return LINKS.filter(({ key }) => props[key]).map(({ key, href, label, Icon }) => (
    <Button key={key} variant="outline" className={TOP_BAR_WIDE_CLASS} asChild>
      <Link href={href}>
        <Icon aria-hidden="true" />
        {label}
      </Link>
    </Button>
  ));
}

/** The same pages on a phone, behind "...". */
export function PlansPhoneMenu(props: PlansLinksProps) {
  const links = LINKS.filter(({ key }) => props[key]);
  if (links.length === 0) return null;
  return (
    <DropdownMenu dir="rtl">
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          aria-label={links.map(({ label }) => label).join(" ו")}
          className="size-11 rounded-xl px-0 has-[>svg]:px-0 lg:hidden"
        >
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44 rounded-xl">
        {links.map(({ key, href, label, Icon }) => (
          <DropdownMenuItem key={key} className="min-h-11 rounded-lg" asChild>
            <Link href={href}>
              <Icon aria-hidden="true" />
              {label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
