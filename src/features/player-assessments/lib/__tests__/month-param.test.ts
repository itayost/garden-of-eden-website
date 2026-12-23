import { describe, expect, it } from "vitest";
import { monthFromParams, monthOptions } from "../month-param";

const TODAY = "2026-02-10";

describe("monthFromParams", () => {
  it("opens on the running month", () => {
    expect(monthFromParams(null, null, TODAY)).toEqual({ year: 2026, month: 2 });
    expect(monthFromParams(13, 2025, TODAY)).toEqual({ year: 2026, month: 2 });
  });

  it("reads a named month, this year's when no year is given", () => {
    expect(monthFromParams(11, 2025, TODAY)).toEqual({ year: 2025, month: 11 });
    expect(monthFromParams(1, null, TODAY)).toEqual({ year: 2026, month: 1 });
    expect(monthFromParams(1, 12, TODAY)).toEqual({ year: 2026, month: 1 });
  });
});

describe("monthOptions", () => {
  it("runs back from the running month across the year", () => {
    const options = monthOptions(TODAY, { year: 2026, month: 2 });
    expect(options.slice(0, 3)).toEqual([
      { value: "2026-02", label: "פברואר 2026" },
      { value: "2026-01", label: "ינואר 2026" },
      { value: "2025-12", label: "דצמבר 2025" },
    ]);
    expect(options).toHaveLength(36);
  });

  it("keeps an older shown month in the list", () => {
    const options = monthOptions(TODAY, { year: 2020, month: 5 });
    expect(options.at(-1)).toEqual({ value: "2020-05", label: "מאי 2020" });
  });
});
