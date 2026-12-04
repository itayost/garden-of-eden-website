import { describe, expect, it } from "vitest";
import {
  VIEW_AS_EXIT_PATH,
  VIEW_AS_TTL_SECONDS,
  blocksInViewAs,
  minutesLeft,
  peekViewAs,
  connectionFailureText,
  pickerHint,
  pickerSearch,
  searchBranchIds,
  viewAsRefusal,
} from "../rules";

const STAFF = "11111111-1111-4111-8111-111111111111";
const TRAINEE = "22222222-2222-4222-8222-222222222222";
const EXPIRES = 2_000_000_000;

describe("view-as ttl", () => {
  it("lasts thirty minutes", () => {
    expect(VIEW_AS_TTL_SECONDS).toBe(30 * 60);
  });
});

describe("peekViewAs", () => {
  const token = `viewas.${STAFF}.${TRAINEE}.${EXPIRES}.${"a".repeat(64)}`;

  it("reads the staff member, the trainee and the expiry", () => {
    expect(peekViewAs(token, EXPIRES - 1)).toEqual({ staffId: STAFF, traineeId: TRAINEE, expiresAt: EXPIRES });
  });

  it("refuses an expired token", () => {
    expect(peekViewAs(token, EXPIRES)).toBeNull();
  });

  it("refuses a wrong prefix, part count, id or expiry", () => {
    expect(peekViewAs(token.replace("viewas", "report"), 0)).toBeNull();
    expect(peekViewAs(`viewas.${STAFF}.${TRAINEE}.${EXPIRES}`, 0)).toBeNull();
    expect(peekViewAs(`viewas.nope.${TRAINEE}.${EXPIRES}.x`, 0)).toBeNull();
    expect(peekViewAs(`viewas.${STAFF}.${TRAINEE}.0${EXPIRES}.x`, 0)).toBeNull();
    expect(peekViewAs(`viewas.${STAFF}.${TRAINEE}.-5.x`, 0)).toBeNull();
    expect(peekViewAs(undefined, 0)).toBeNull();
  });
});

describe("blocksInViewAs", () => {
  const req = (method: string, pathname: string, referer: string | null = null, serverAction = false) => ({
    method,
    pathname,
    referer,
    serverAction,
  });

  it("lets every read through", () => {
    expect(blocksInViewAs(req("GET", "/dashboard"))).toBe(false);
    expect(blocksInViewAs(req("HEAD", "/dashboard/schedule"))).toBe(false);
    expect(blocksInViewAs(req("OPTIONS", "/dashboard"))).toBe(false);
  });

  it("lets a server action through to the trainee area, where it runs with no staff identity", () => {
    expect(blocksInViewAs(req("POST", "/dashboard/schedule", null, true))).toBe(false);
  });

  it("blocks any other write to a trainee page", () => {
    expect(blocksInViewAs(req("POST", "/dashboard/schedule"))).toBe(true);
    expect(blocksInViewAs(req("PUT", "/dashboard"))).toBe(true);
  });

  it("blocks a write sent from a trainee page to another address, action or not", () => {
    expect(blocksInViewAs(req("POST", "/api/images/avatar", "https://www.edengarden.co.il/dashboard/profile"))).toBe(true);
    expect(blocksInViewAs(req("DELETE", "/api/x", "https://x.test/dashboard"))).toBe(true);
    expect(blocksInViewAs(req("POST", "/admin/users", "https://x.test/dashboard", true))).toBe(true);
  });

  it("leaves staff writes from the admin area alone", () => {
    expect(blocksInViewAs(req("POST", "/admin/users", "https://x.test/admin/users", true))).toBe(false);
    expect(blocksInViewAs(req("POST", "/api/x", "https://x.test/dashboardish"))).toBe(false);
    expect(blocksInViewAs(req("POST", "/api/x", "not a url"))).toBe(false);
  });

  it("always lets the exit through", () => {
    expect(blocksInViewAs(req("POST", VIEW_AS_EXIT_PATH, "https://x.test/dashboard"))).toBe(false);
  });

  it("does not treat a look-alike path as the trainee area", () => {
    expect(blocksInViewAs(req("POST", "/dashboards"))).toBe(false);
  });
});

describe("viewAsRefusal", () => {
  const trainee = { role: "trainee", deleted: false };

  it("lets an admin or a trainer view a live trainee in scope", () => {
    expect(viewAsRefusal({ actorRole: "admin", target: trainee, inScope: true })).toBeNull();
    expect(viewAsRefusal({ actorRole: "trainer", target: trainee, inScope: true })).toBeNull();
  });

  it("refuses anyone but staff", () => {
    expect(viewAsRefusal({ actorRole: "trainee", target: trainee, inScope: true })).not.toBeNull();
    expect(viewAsRefusal({ actorRole: null, target: trainee, inScope: true })).not.toBeNull();
  });

  it("refuses a missing, deleted or non-trainee profile", () => {
    expect(viewAsRefusal({ actorRole: "admin", target: null, inScope: true })).not.toBeNull();
    expect(viewAsRefusal({ actorRole: "admin", target: { role: "trainee", deleted: true }, inScope: true })).not.toBeNull();
    expect(viewAsRefusal({ actorRole: "admin", target: { role: "trainer", deleted: false }, inScope: true })).not.toBeNull();
  });

  it("refuses a trainee outside the caller's branches", () => {
    expect(viewAsRefusal({ actorRole: "trainer", target: trainee, inScope: false })).not.toBeNull();
  });
});

describe("minutesLeft", () => {
  it("rounds up and never goes below zero", () => {
    expect(minutesLeft(EXPIRES, EXPIRES - VIEW_AS_TTL_SECONDS)).toBe(30);
    expect(minutesLeft(EXPIRES, EXPIRES - 61)).toBe(2);
    expect(minutesLeft(EXPIRES, EXPIRES - 1)).toBe(1);
    expect(minutesLeft(EXPIRES, EXPIRES + 10)).toBe(0);
  });
});

describe("pickerSearch", () => {
  it("searches a phone by its digits, without the leading zero or country code", () => {
    expect(pickerSearch("052-123 4567")).toEqual({ kind: "phone", digits: "521234567" });
    expect(pickerSearch("+972521234567")).toEqual({ kind: "phone", digits: "521234567" });
    expect(pickerSearch("0521")).toEqual({ kind: "phone", digits: "521" });
  });

  it("searches a name, dropping the characters the filter would read as syntax", () => {
    expect(pickerSearch("  יואב  ")).toEqual({ kind: "name", text: "יואב" });
    expect(pickerSearch("a%b_c*d,e(f)g\\")).toEqual({ kind: "name", text: "abcdefg" });
  });

  it("is nothing for a term too short to narrow the list", () => {
    expect(pickerSearch("")).toEqual({ kind: "none" });
    expect(pickerSearch(" י ")).toEqual({ kind: "none" });
    expect(pickerSearch("05")).toEqual({ kind: "none" });
    expect(pickerSearch("%%")).toEqual({ kind: "none" });
  });

  it("caps a long term", () => {
    const result = pickerSearch("א".repeat(100));
    expect(result.kind === "name" && result.text.length).toBe(40);
  });
});

describe("searchBranchIds", () => {
  const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

  it("leaves an Admin with no branch chosen unfiltered", () => {
    expect(searchBranchIds({ kind: "all" }, null)).toBeNull();
  });

  it("narrows an Admin to the chosen branch", () => {
    expect(searchBranchIds({ kind: "all" }, A)).toEqual([A]);
  });

  it("limits a trainer to their own branches", () => {
    expect(searchBranchIds({ kind: "branches", ids: [A, B] }, null)).toEqual([A, B]);
  });

  it("finds nobody for a branch outside the trainer's scope", () => {
    expect(searchBranchIds({ kind: "branches", ids: [A] }, B)).toEqual([]);
  });

  it("finds nobody for a trainer with no branches", () => {
    expect(searchBranchIds({ kind: "branches", ids: [] }, null)).toEqual([]);
  });
});

describe("pickerHint", () => {
  it("says nothing with nothing typed", () => {
    expect(pickerHint("")).toBeNull();
    expect(pickerHint("   ")).toBeNull();
  });

  it("says nothing once the term searches", () => {
    expect(pickerHint("דנ")).toBeNull();
    expect(pickerHint("0521")).toBeNull();
    expect(pickerHint("052")).toBe("phone_short");
  });

  it("asks for a second letter", () => {
    expect(pickerHint("ד")).toBe("name_short");
  });

  it("asks for a third digit", () => {
    expect(pickerHint("05")).toBe("phone_short");
    expect(pickerHint("+")).toBe("phone_short");
  });

  it("asks for letters or digits when only symbols were typed", () => {
    expect(pickerHint("%%")).toBe("no_letters");
    expect(pickerHint("( )")).toBe("no_letters");
  });

  it("agrees with pickerSearch on every term", () => {
    for (const term of ["", "a", "ab", "1", "12", "123", "%", "%a", "a%b", "0", "+972"]) {
      expect(pickerHint(term) === null || pickerSearch(term).kind === "none").toBe(true);
    }
  });
});

describe("connectionFailureText", () => {
  it("names the missing connection when offline", () => {
    expect(connectionFailureText(false)).toContain("אין חיבור");
  });

  it("asks to try again when online", () => {
    expect(connectionFailureText(true)).toContain("נסו שוב");
  });
});
