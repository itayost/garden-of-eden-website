import {
  CalendarCheck,
  FileText,
  GraduationCap,
  Home,
  TrendingUp,
  UserCog,
  Dumbbell,
  Utensils,
} from "lucide-react";
import { isPathAllowedForTier, type AccessTier } from "@/lib/access/course-access";
import { isActivePath } from "@/lib/utils/active-path";
import { derivePageTitles, type NavCapabilities, type NavItem } from "@/lib/navigation/types";

/*
 * The trainee area in five places (Itay, 2026-12-20): ראשי, אימונים, התקדמות,
 * למידה, עוד. A place that holds several pages shows them as a tab row on top
 * of each page (hubTabs); every page keeps its own address.
 */

const SCHEDULE = "/dashboard/schedule";
const WORKOUT = "/dashboard/workout";
const PROGRESS = "/dashboard/progress";
const ASSESSMENTS = "/dashboard/assessments";
const RANKINGS = "/dashboard/rankings";
const COURSES = "/dashboard/courses";
const BOOK = "/dashboard/book";
const VIDEOS = "/dashboard/videos";
const MENTAL = "/dashboard/mental";

/** Training is a place in the bar when the trainee books here or has an online plan to follow. */
function hasTrainingPlace(caps: NavCapabilities): boolean {
  return caps.booking || caps.online;
}

/**
 * The menu for this trainee, already fitted to their capabilities. The
 * sidebar reads it in order; the bottom bar takes the mobilePrimary items by
 * mobileOrder and puts the rest under "עוד".
 */
export function dashboardNav(caps: NavCapabilities): NavItem[] {
  const training = hasTrainingPlace(caps);
  const items: (NavItem | false)[] = [
    { href: "/dashboard", label: "ראשי", icon: Home, exact: true, mobilePrimary: true, mobileOrder: 1 },
    training && {
      href: caps.booking ? SCHEDULE : WORKOUT,
      label: "אימונים",
      icon: CalendarCheck,
      mobilePrimary: true,
      mobileOrder: 2,
      activeOn: [SCHEDULE, WORKOUT],
    },
    { href: PROGRESS, label: "התקדמות", icon: TrendingUp, mobilePrimary: true, mobileOrder: 3, activeOn: [ASSESSMENTS, RANKINGS] },
    {
      href: caps.courses ? COURSES : BOOK,
      label: "למידה",
      icon: GraduationCap,
      mobilePrimary: true,
      mobileOrder: 4,
      activeOn: [COURSES, BOOK, VIDEOS, MENTAL],
    },
    // Without a training place the forms keep their spot in the bar, and the
    // coach's workout stays reachable under "עוד".
    { href: "/dashboard/forms", label: "שאלונים", icon: FileText, mobilePrimary: !training, mobileOrder: training ? 1 : 5 },
    !training && { href: WORKOUT, label: "האימון שלי", icon: Dumbbell, mobileOrder: 2 },
    { href: "/dashboard/nutrition", label: "תזונה", icon: Utensils, mobileOrder: 3 },
    { href: "/dashboard/profile", label: "פרופיל", icon: UserCog, mobileOrder: 4 },
  ];
  return items.filter((item): item is NavItem => item !== false);
}

/** Whether a menu item is lit on this page. */
export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (isActivePath(pathname, item.href, item.exact)) return true;
  return (item.activeOn ?? []).some((href) => isActivePath(pathname, href));
}

export interface HubTab {
  href: string;
  label: string;
  active: boolean;
}

type TabDef = { href: string; label: string; show: boolean };

function hubTabDefs(pathname: string, caps: NavCapabilities): TabDef[] | null {
  const under = (...hrefs: string[]) => hrefs.some((href) => isActivePath(pathname, href));
  if (under(SCHEDULE, WORKOUT)) {
    if (!hasTrainingPlace(caps)) return null;
    return [
      { href: SCHEDULE, label: "הרשמה לאימונים", show: caps.booking },
      { href: WORKOUT, label: "האימון שלי", show: true },
    ];
  }
  if (under(PROGRESS, ASSESSMENTS, RANKINGS)) {
    return [
      { href: PROGRESS, label: "הרמה שלי", show: true },
      { href: ASSESSMENTS, label: "מבדקים", show: caps.inPerson },
      { href: RANKINGS, label: "שיאים", show: caps.inPerson },
    ];
  }
  if (under(COURSES, BOOK, VIDEOS, MENTAL)) {
    return [
      { href: COURSES, label: "קורסים", show: caps.courses },
      { href: BOOK, label: "ספר פיתוח", show: true },
      { href: VIDEOS, label: "תרגילי בית", show: true },
      { href: MENTAL, label: "מנטל", show: true },
    ];
  }
  return null;
}

/**
 * The tab row of the place this page belongs to, or null when the page is in
 * no such place or only one of its pages is open to this trainee.
 */
export function hubTabs(pathname: string, caps: NavCapabilities, tier: AccessTier): HubTab[] | null {
  const defs = hubTabDefs(pathname, caps);
  if (!defs) return null;
  const tabs = defs
    .filter((tab) => tab.show && isPathAllowedForTier(tier, tab.href))
    .map((tab) => ({ href: tab.href, label: tab.label, active: isActivePath(pathname, tab.href) }));
  return tabs.length > 1 ? tabs : null;
}

export const DASHBOARD_PAGE_TITLES = derivePageTitles(
  dashboardNav({ booking: false, courses: true, inPerson: true, online: false }),
  {
    [SCHEDULE]: "אימונים",
    [WORKOUT]: "האימון שלי",
    [PROGRESS]: "התקדמות",
    [ASSESSMENTS]: "מבדקים",
    [RANKINGS]: "שיאים",
    [COURSES]: "קורסים",
    [BOOK]: "ספר פיתוח",
    [VIDEOS]: "תרגילים לבית",
    [MENTAL]: "הקלטות מנטל",
    "/dashboard/book/parents": "להורים",
    "/dashboard/forms/next-game": "המשחק הבא שלי",
    "/dashboard/forms/nutrition": "שאלון תזונה",
    "/dashboard/forms/post-workout": "שאלון אחרי אימון",
    "/dashboard/forms/pre-workout": "שאלון לפני אימון",
    "/dashboard/forms/mental": "שאלון מנטלי",
    "/dashboard/settings": "הגדרות",
    "/dashboard/settings/security": "אבטחה",
  },
);
