import { describe, expect, it } from "vitest";
import { ownEquipment } from "../own-equipment";

describe("ownEquipment", () => {
  it("turns the intake's answer into the library's kinds, with body weight", () => {
    expect(ownEquipment(["dumbbells", "cones"])).toEqual(["bw", "db", "cone", "ladder"]);
  });
  it("answers null when nothing known was named, so no filter is offered", () => {
    expect(ownEquipment(undefined)).toBeNull();
    expect(ownEquipment([])).toBeNull();
    expect(ownEquipment(["other", "rack", 3])).toBeNull();
  });
});
