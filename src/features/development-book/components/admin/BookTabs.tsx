"use client";

import { LinkTabs } from "@/components/admin/lists/LinkTabs";

export const BOOK_PATH = "/admin/book";
const MUSCLES_PATH = `${BOOK_PATH}/muscles`;
const METRICS_PATH = `${BOOK_PATH}/metrics`;

const PATH = { parameters: BOOK_PATH, muscles: MUSCLES_PATH, metrics: METRICS_PATH } as const;

/** The book's three lists; the metric map is the Admins' own. */
export function BookTabs({ active, isAdmin }: { active: keyof typeof PATH; isAdmin: boolean }) {
  const tabs = [
    { href: PATH.parameters, label: "פרמטרים" },
    { href: PATH.muscles, label: "שרירים" },
    ...(isAdmin ? [{ href: PATH.metrics, label: "מיפוי מדדים" }] : []),
  ];
  return <LinkTabs label="חלקי הספר" tabs={tabs} active={PATH[active]} />;
}
