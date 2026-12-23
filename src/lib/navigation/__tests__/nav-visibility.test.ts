import { ClipboardList } from "lucide-react";
import { describe, expect, test } from "vitest";
import { ADMIN_NAV_FLAT, ADMIN_PAGE_TITLES } from "../admin-nav";
import { isNavItemActive, isNavItemVisible, type NavItem } from "../types";

const item = (over: Partial<NavItem>): NavItem => ({
  href: "/x",
  label: "x",
  icon: ClipboardList,
  ...over,
});

describe("isNavItemVisible", () => {
  test("adminOnly stays Admin-only", () => {
    expect(isNavItemVisible(item({ adminOnly: true }), { isAdmin: true, managesBranch: false })).toBe(true);
    expect(isNavItemVisible(item({ adminOnly: true }), { isAdmin: false, managesBranch: true })).toBe(false);
  });

  test("adminOrManager shows to Admins and managers only", () => {
    expect(isNavItemVisible(item({ adminOrManager: true }), { isAdmin: true, managesBranch: false })).toBe(true);
    expect(isNavItemVisible(item({ adminOrManager: true }), { isAdmin: false, managesBranch: true })).toBe(true);
    expect(isNavItemVisible(item({ adminOrManager: true }), { isAdmin: false, managesBranch: false })).toBe(false);
  });

  test("plain items show to all staff", () => {
    expect(isNavItemVisible(item({}), { isAdmin: false, managesBranch: false })).toBe(true);
  });
});

describe("the staff menu's exercises item", () => {
  const entry = ADMIN_NAV_FLAT.find((nav) => nav.href === "/admin/workouts/exercises")!;

  test("is lit on every page of its tabs, and only there", () => {
    for (const tab of ["exercises", "programs", "templates", "equipment"]) {
      expect(isNavItemActive(`/admin/workouts/${tab}`, entry)).toBe(true);
    }
    expect(isNavItemActive("/admin/videos", entry)).toBe(false);
  });

  test("names those pages in the top bar", () => {
    expect(ADMIN_PAGE_TITLES["/admin/workouts"]).toBe(entry.label);
  });
});
