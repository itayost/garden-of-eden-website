"use client";

import { usePathname } from "next/navigation";
import { LinkTabs } from "@/components/admin/lists/LinkTabs";

const TABS = [
  { label: "תרגילים", href: "/admin/workouts/exercises" },
  { label: "תוכניות", href: "/admin/workouts/programs" },
  { label: "תבניות", href: "/admin/workouts/templates" },
  { label: "ציוד", href: "/admin/workouts/equipment" },
] as const;

export default function WorkoutsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const active = TABS.find((tab) => pathname.startsWith(tab.href))?.href ?? "";

  return (
    <div className="space-y-4 lg:space-y-5">
      <LinkTabs label="תרגילים ותוכניות" tabs={TABS} active={active} />
      {children}
    </div>
  );
}
