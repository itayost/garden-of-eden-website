import { describe, expect, it } from "vitest";

import { groupBy, unique } from "../collections";

describe("unique", () => {
  it("keeps the first of each value, in order", () => {
    expect(unique(["b", "a", "b", "c", "a"])).toEqual(["b", "a", "c"]);
  });

  it("returns a new array", () => {
    const input = ["a"];
    expect(unique(input)).not.toBe(input);
  });
});

describe("groupBy", () => {
  it("groups items by key, keeping their order", () => {
    const groups = groupBy(
      [
        { k: "x", n: 1 },
        { k: "y", n: 2 },
        { k: "x", n: 3 },
      ],
      (item) => item.k,
    );
    expect([...groups.keys()]).toEqual(["x", "y"]);
    expect(groups.get("x")?.map((item) => item.n)).toEqual([1, 3]);
  });

  it("returns an empty map for no items", () => {
    expect(groupBy([], () => "k").size).toBe(0);
  });
});
