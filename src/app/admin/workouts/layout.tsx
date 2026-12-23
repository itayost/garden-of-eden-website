"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface WorkoutsTab {
  label: string;
  href: string;
  isActive: (pathname: string) => boolean;
}

const TABS: WorkoutsTab[] = [
  {
    label: "תרגילים",
    href: "/admin/workouts/exercises",
    isActive: (pathname) => pathname.startsWith("/admin/workouts/exercises"),
  },
  {
    label: "תוכניות",
    href: "/admin/workouts/programs",
    isActive: (pathname) => pathname.startsWith("/admin/workouts/programs"),
  },
  {
    label: "תבניות",
    href: "/admin/workouts/templates",
    isActive: (pathname) => pathname.startsWith("/admin/workouts/templates"),
  },
  {
    label: "ציוד",
    href: "/admin/workouts/equipment",
    isActive: (pathname) => pathname.startsWith("/admin/workouts/equipment"),
  },
];

export default function WorkoutsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="space-y-4 lg:space-y-5">
      {/* Links that look like tabs are still links: a tablist would promise
          arrow-key navigation and a tabpanel that do not exist here. */}
      <nav
        aria-label="תרגילים ותוכניות"
        className="flex w-full gap-1 rounded-xl border border-forest/10 bg-card p-1 lg:w-fit"
      >
        {TABS.map((tab) => {
          const active = tab.isActive(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-3.5 text-sm font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring lg:h-10",
                active ? "bg-forest text-brand-lime" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {children}
    </div>
  );
}
