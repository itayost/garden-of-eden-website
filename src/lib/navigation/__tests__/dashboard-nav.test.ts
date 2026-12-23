import { describe, expect, test } from "vitest";
import { dashboardNav, hubTabs } from "../dashboard-nav";
import { isNavItemActive } from "../types";
import { splitBottomNav, type NavCapabilities } from "../types";

const KIRYAT_ATA: NavCapabilities = { booking: true, courses: true, inPerson: true, online: false };
const HAIFA: NavCapabilities = { booking: false, courses: true, inPerson: true, online: false };
const ONLINE: NavCapabilities = { booking: false, courses: true, inPerson: false, online: true };

const barLabels = (caps: NavCapabilities) => splitBottomNav(dashboardNav(caps)).main.map((i) => i.label);
const moreLabels = (caps: NavCapabilities) => splitBottomNav(dashboardNav(caps)).more.map((i) => i.label);

describe("dashboardNav", () => {
  test("Kiryat Ata: home, training, progress, learning in the bar; forms under more", () => {
    expect(barLabels(KIRYAT_ATA)).toEqual(["ראשי", "אימונים", "התקדמות", "למידה"]);
    expect(moreLabels(KIRYAT_ATA)).toEqual(["שאלונים", "תזונה", "פרופיל"]);
  });

  test("Haifa, with no booking and no online plan: forms take the training slot", () => {
    expect(barLabels(HAIFA)).toEqual(["ראשי", "התקדמות", "למידה", "שאלונים"]);
    expect(moreLabels(HAIFA)).toEqual(["האימון שלי", "תזונה", "פרופיל"]);
  });

  test("online: training opens the coach's workout", () => {
    const training = dashboardNav(ONLINE).find((i) => i.label === "אימונים");
    expect(training?.href).toBe("/dashboard/workout");
    expect(dashboardNav(KIRYAT_ATA).find((i) => i.label === "אימונים")?.href).toBe("/dashboard/schedule");
  });

  test("learning opens the courses while one is published, else the book", () => {
    expect(dashboardNav(KIRYAT_ATA).find((i) => i.label === "למידה")?.href).toBe("/dashboard/courses");
    expect(dashboardNav({ ...KIRYAT_ATA, courses: false }).find((i) => i.label === "למידה")?.href).toBe("/dashboard/book");
  });

  test("every place stays lit on the pages it holds", () => {
    const progress = dashboardNav(KIRYAT_ATA).find((i) => i.label === "התקדמות")!;
    expect(isNavItemActive("/dashboard/rankings", progress)).toBe(true);
    expect(isNavItemActive("/dashboard/assessments", progress)).toBe(true);
    const learning = dashboardNav(KIRYAT_ATA).find((i) => i.label === "למידה")!;
    expect(isNavItemActive("/dashboard/book/parents", learning)).toBe(true);
    expect(isNavItemActive("/dashboard/mental", learning)).toBe(true);
    const home = dashboardNav(KIRYAT_ATA).find((i) => i.label === "ראשי")!;
    expect(isNavItemActive("/dashboard/progress", home)).toBe(false);
  });
});

describe("hubTabs", () => {
  test("progress: level, assessments and records for an in-person trainee", () => {
    expect(hubTabs("/dashboard/assessments", KIRYAT_ATA, "full")?.map((t) => t.label)).toEqual([
      "הרמה שלי",
      "מבדקים",
      "שיאים",
    ]);
  });

  test("an online trainee gets one progress page and no tab row", () => {
    expect(hubTabs("/dashboard/progress", ONLINE, "full")).toBeNull();
  });

  test("training tabs only where training is a place in the bar", () => {
    expect(hubTabs("/dashboard/workout", KIRYAT_ATA, "full")?.map((t) => t.href)).toEqual([
      "/dashboard/schedule",
      "/dashboard/workout",
    ]);
    expect(hubTabs("/dashboard/workout", HAIFA, "full")).toBeNull();
    expect(hubTabs("/dashboard/workout", ONLINE, "full")).toBeNull();
  });

  test("learning keeps the tab of the page open, deeper pages included", () => {
    const tabs = hubTabs("/dashboard/book/parents", KIRYAT_ATA, "full");
    expect(tabs?.map((t) => t.label)).toEqual(["קורסים", "ספר פיתוח", "תרגילי בית", "מנטל"]);
    expect(tabs?.find((t) => t.active)?.label).toBe("ספר פיתוח");
  });

  test("a course-only trainee sees no tabs for pages they cannot open", () => {
    expect(hubTabs("/dashboard/courses", KIRYAT_ATA, "course_only")).toBeNull();
  });

  test("pages outside the hubs get no tabs", () => {
    expect(hubTabs("/dashboard", KIRYAT_ATA, "full")).toBeNull();
    expect(hubTabs("/dashboard/forms", KIRYAT_ATA, "full")).toBeNull();
  });
});
