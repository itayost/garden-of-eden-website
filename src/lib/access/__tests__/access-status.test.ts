import { describe, expect, test } from "vitest";
import type { CourseViewer } from "@/features/course/lib/course-access-rule";
import { appAccessStatus, arboxAccess, courseAccessStatus } from "../access-status";
import type { AccessFacts } from "../course-access";

const today = "2026-12-22";
const facts: AccessFacts = { arboxPaidTraining: true, arboxBoughtCourse: false, accessOverride: null };
const arbox = { userId: 777, syncedOn: today };

describe("appAccessStatus", () => {
  test("says everything is open because he paid for training", () => {
    expect(appAccessStatus(facts, arbox, today)).toEqual({
      state: "הכל פתוח",
      manual: false,
      why: "שילם על אימונים. לפי Arbox (מזהה 777), עודכן היום.",
    });
  });

  test("a buyer of the course alone sees the digital course", () => {
    const buyer = { ...facts, arboxPaidTraining: false, arboxBoughtCourse: true };
    expect(appAccessStatus(buyer, { ...arbox, syncedOn: "2026-12-20" }, today)).toEqual({
      state: "רק הקורס הדיגיטלי",
      manual: false,
      why: "קנה את הקורס הדיגיטלי, לא שילם על אימונים. לפי Arbox (מזהה 777), עודכן ב-20.12.",
    });
  });

  test("an admin's choice is marked, and Arbox's reason still shows", () => {
    const limited: AccessFacts = { ...facts, accessOverride: "course_only" };
    expect(appAccessStatus(limited, arbox, today)).toMatchObject({ state: "רק הקורס הדיגיטלי", manual: true });
    expect(arboxAccess(limited, true)).toEqual({ state: "הכל פתוח", reason: "שילם על אימונים" });
  });

  test("a trainee with no Arbox link keeps everything", () => {
    const none = { ...facts, arboxPaidTraining: false };
    expect(appAccessStatus(none, { userId: null, syncedOn: null }, today)).toEqual({
      state: "הכל פתוח",
      manual: false,
      why: "לא מקושר ל-Arbox.",
    });
  });
});

const viewer: CourseViewer = {
  role: "trainee",
  isActive: true,
  seenTrainingOn: null,
  accessUntil: null,
  boughtCourse: false,
  courseOnly: false,
};
const on = { today, lastGoodSweepOn: "2026-12-21" };
const off = { today, lastGoodSweepOn: null };

describe("courseAccessStatus", () => {
  test("open while he trains now", () => {
    expect(courseAccessStatus({ ...viewer, seenTrainingOn: "2026-12-21" }, on)).toEqual({
      state: "פתוחים",
      manual: false,
      why: "מתאמן עכשיו: מנוי, כרטיסייה או מסלול פעילים ב-21.12.",
    });
  });

  test("closed when nothing runs, and the digital course stays for its buyer", () => {
    expect(courseAccessStatus({ ...viewer, seenTrainingOn: "2026-10-01" }, on).state).toBe("סגורים");
    expect(courseAccessStatus({ ...viewer, boughtCourse: true }, on).state).toBe("רק הקורס הדיגיטלי");
  });

  test("open until the admin's day, which counts through that day", () => {
    expect(courseAccessStatus({ ...viewer, accessUntil: "2027-01-31" }, on)).toEqual({
      state: "פתוחים עד 31.1.2027",
      manual: true,
      why: "לא מתאמן עכשיו, הושאר לו עד התאריך הזה.",
    });
    expect(courseAccessStatus({ ...viewer, accessUntil: today }, on).manual).toBe(true);
    expect(courseAccessStatus({ ...viewer, accessUntil: "2026-12-21" }, on).state).toBe("סגורים");
  });

  test("a trainee limited to the digital course is not opened by a day", () => {
    const status = courseAccessStatus({ ...viewer, courseOnly: true, accessUntil: "2027-01-31" }, on);
    expect(status).toMatchObject({ state: "רק הקורס הדיגיטלי", manual: false });
    expect(status.why).toContain("31.1.2027");
  });

  test("before the check of who trains is on, every active account opens them", () => {
    expect(courseAccessStatus(viewer, off).state).toBe("פתוחים");
    expect(courseAccessStatus({ ...viewer, isActive: false }, off).state).toBe("סגורים למי שלא פעיל");
    expect(courseAccessStatus({ ...viewer, accessUntil: "2027-01-31" }, off).why).toContain("31.1.2027");
  });
});
