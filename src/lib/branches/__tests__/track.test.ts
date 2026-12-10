import { describe, expect, it } from "vitest";
import { isInPerson, trackOf } from "../track";

const physical = { isOnline: false };
const online = { isOnline: true };

describe("trackOf", () => {
  it("is none with no branch", () => {
    expect(trackOf([])).toBe("none");
  });

  it("is in_person with physical branches only", () => {
    expect(trackOf([physical])).toBe("in_person");
    expect(trackOf([physical, physical])).toBe("in_person");
  });

  it("is online with the online branch only", () => {
    expect(trackOf([online])).toBe("online");
  });

  it("is hybrid with both", () => {
    expect(trackOf([online, physical])).toBe("hybrid");
    expect(trackOf([physical, online])).toBe("hybrid");
  });
});

describe("isInPerson", () => {
  it("is false only for the online track", () => {
    expect(isInPerson("online")).toBe(false);
    expect(isInPerson("in_person")).toBe(true);
    expect(isInPerson("hybrid")).toBe(true);
    // No branch yet: the app as it always was, nothing hidden.
    expect(isInPerson("none")).toBe(true);
  });
});
