import { describe, expect, it } from "vitest";
import type { ProfileWithBranches } from "@/types/branches";
import { filterUsers, USER_FILTER_ALL, type UserFilters } from "../user-filter";

const user = (over: Partial<ProfileWithBranches>): ProfileWithBranches => ({
  id: "u",
  full_name: "איתי מזרחי",
  phone: "+972500000011",
  role: "trainee",
  is_active: true,
  position: null,
  avatar_url: null,
  deleted_at: null,
  created_at: "2026-01-01T00:00:00Z",
  branchIds: ["b1"],
  branchNames: ["חיפה"],
  ...over,
});

const none: UserFilters = {
  search: "",
  role: USER_FILTER_ALL,
  status: USER_FILTER_ALL,
  position: "all",
  branch: "all",
  showDeleted: false,
};

const ids = (users: ProfileWithBranches[], filters: Partial<UserFilters>) =>
  filterUsers(users, { ...none, ...filters }).map((u) => u.id);

describe("filterUsers", () => {
  it("hides deleted users unless asked for them", () => {
    const users = [user({ id: "a" }), user({ id: "b", deleted_at: "2026-02-01T00:00:00Z" })];
    expect(ids(users, {})).toEqual(["a"]);
    expect(ids(users, { showDeleted: true })).toEqual(["a", "b"]);
  });

  it("finds by a part of the name or of the phone, however the phone is typed", () => {
    const users = [user({ id: "a" }), user({ id: "b", full_name: "נועה ברק", phone: "+972521234567" })];
    expect(ids(users, { search: " נועה " })).toEqual(["b"]);
    expect(ids(users, { search: "052123" })).toEqual(["b"]);
    expect(ids(users, { search: "+972500000011" })).toEqual(["a"]);
  });

  it("a user with no name or phone is only left out of a search", () => {
    const users = [user({ id: "a", full_name: null, phone: null })];
    expect(ids(users, {})).toEqual(["a"]);
    expect(ids(users, { search: "נועה" })).toEqual([]);
  });

  it("narrows by role, account state, position and branch together", () => {
    const users = [
      user({ id: "a" }),
      user({ id: "b", role: "trainer" }),
      user({ id: "c", is_active: false }),
      user({ id: "d", branchIds: [] }),
    ];
    expect(ids(users, { role: "trainer" })).toEqual(["b"]);
    expect(ids(users, { status: "inactive" })).toEqual(["c"]);
    expect(ids(users, { status: "active", role: "trainee", branch: "b1" })).toEqual(["a"]);
    expect(ids(users, { branch: "none" })).toEqual(["d"]);
    expect(ids(users, { position: "none", role: "trainer" })).toEqual(["b"]);
  });
});
