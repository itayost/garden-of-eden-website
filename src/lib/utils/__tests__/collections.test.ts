import { describe, expect, it } from "vitest";

import { countBy, groupBy, moveOne, unique } from "../collections";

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

describe("moveOne", () => {
  it("swaps with the neighbour and never mutates", () => {
    const list = ["a", "b", "c"];
    expect(moveOne(list, 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveOne(list, 2, -1)).toEqual(["a", "c", "b"]);
    expect(list).toEqual(["a", "b", "c"]);
  });
  it("past an end nothing moves", () => {
    expect(moveOne(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(moveOne(["a", "b"], 1, 1)).toEqual(["a", "b"]);
  });
});

describe("countBy", () => {
  it("counts each key", () => {
    expect([...countBy(["a", "b", "a"])]).toEqual([["a", 2], ["b", 1]]);
  });
});
