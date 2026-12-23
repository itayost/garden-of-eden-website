import type { LucideIcon } from "lucide-react";
import { isPathAllowedForTier, type AccessTier } from "@/lib/access/course-access";
import { isActivePath } from "@/lib/utils/active-path";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  adminOnly?: boolean;
  /** Shown to Admins and to Branch managers (a Trainer who manages a branch). */
  adminOrManager?: boolean;
  mobilePrimary?: boolean;
  // Order within the mobile bottom-nav bar / "עוד" sheet (independent of the
  // sidebar's list order, so both surfaces read one config yet keep their own order).
  mobileOrder?: number;
  /**
   * Shown only when the viewer has this capability: a bookable branch, a
   * published course, a track that trains in person (isInPerson()), or an
   * online or hybrid track.
   */
  requires?: "booking" | "courses" | "inPerson" | "online";
  /** Other paths (and their children) that light this item, for a place that holds several pages. */
  activeOn?: string[];
};

/** Whether a menu item is lit on this page. */
export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (isActivePath(pathname, item.href, item.exact)) return true;
  return (item.activeOn ?? []).some((href) => isActivePath(pathname, href));
}

export type NavSection = {
  label: string;
  items: NavItem[];
};

export function splitBottomNav(
  items: NavItem[],
): { main: NavItem[]; more: NavItem[] } {
  const byMobileOrder = (a: NavItem, b: NavItem) =>
    (a.mobileOrder ?? Number.MAX_SAFE_INTEGER) -
    (b.mobileOrder ?? Number.MAX_SAFE_INTEGER);
  return {
    main: items.filter((i) => i.mobilePrimary).sort(byMobileOrder),
    more: items.filter((i) => !i.mobilePrimary).sort(byMobileOrder),
  };
}

/** What the viewer may see beyond the tier: each key matches a NavItem.requires value. */
export type NavCapabilities = Record<NonNullable<NavItem["requires"]>, boolean>;

/** Drop items whose capability the viewer lacks. Cosmetic; the page redirects on its own. */
export function filterNavForCapabilities(
  items: NavItem[],
  capabilities: NavCapabilities,
): NavItem[] {
  return items.filter((item) => !item.requires || capabilities[item.requires]);
}

/** Who is looking at the staff menu, for the role-gated items. */
export type NavViewer = { isAdmin: boolean; managesBranch: boolean };

/** Whether a staff menu item shows for this viewer. Cosmetic; the page gates itself. */
export function isNavItemVisible(item: NavItem, viewer: NavViewer): boolean {
  if (item.adminOnly) return viewer.isAdmin;
  if (item.adminOrManager) return viewer.isAdmin || viewer.managesBranch;
  return true;
}

export function derivePageTitles(
  items: NavItem[],
  extra: Record<string, string> = {},
): Record<string, string> {
  return {
    ...Object.fromEntries(items.map((i) => [i.href, i.label])),
    ...extra,
  };
}

/**
 * Drop nav items the tier cannot open.
 *
 * Cosmetic only -- the middleware is what actually enforces access. This just
 * stops a course-only trainee being shown links that would bounce them straight
 * back to the course.
 */
export function filterNavForTier(
  items: NavItem[],
  tier: AccessTier,
): NavItem[] {
  if (tier === "full") return items;

  const allowed = items.filter((item) => isPathAllowedForTier(tier, item.href));

  // None of the pages a course-only trainee can reach is marked mobilePrimary,
  // so filtering alone would leave splitBottomNav with an empty main bar and
  // hide their only content page behind the "עוד" sheet. With this few items
  // they all belong in the bar.
  return allowed.map((item, index) => ({
    ...item,
    mobilePrimary: true,
    mobileOrder: index + 1,
  }));
}
